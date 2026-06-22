<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, GET, OPTIONS");

$host = 'localhost';
$db = 'pup';
$user = 'root';
$pass = '';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$db;charset=utf8mb4", $user, $pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch (\PDOException $e) {
    echo json_encode(["status" => "error", "message" => "Database connection failed"]);
    exit;
}

$action = $_GET['action'] ?? $_POST['action'] ?? '';

switch ($action) {

    // CREATE: Add a brand new program
    case 'add_program':
        $data = json_decode(file_get_contents('php://input'), true);
        if ($data) {
            $stmt = $pdo->prepare("INSERT INTO programs (course_code, title, department, description, required_skills, ideal_strand, board_exam) VALUES (?, ?, ?, ?, ?, ?, ?)");
            $stmt->execute([
                $data['code'],
                $data['title'],
                $data['dept'],
                $data['desc'],
                $data['skills'],
                $data['strand'],
                $data['board']
            ]);
            echo json_encode(["status" => "success", "message" => "Program added successfully."]);
        } else {
            echo json_encode(["status" => "error", "message" => "Invalid data received."]);
        }
        break;

    // UPDATE: Edit an existing program
    case 'update_program':
        $data = json_decode(file_get_contents('php://input'), true);
        if ($data && isset($data['id'])) {
            $stmt = $pdo->prepare("UPDATE programs SET course_code=?, title=?, department=?, description=?, required_skills=?, ideal_strand=?, board_exam=? WHERE id=?");
            $stmt->execute([
                $data['code'],
                $data['title'],
                $data['dept'],
                $data['desc'],
                $data['skills'],
                $data['strand'],
                $data['board'],
                $data['id']
            ]);
            echo json_encode(["status" => "success", "message" => "Program updated successfully."]);
        } else {
            echo json_encode(["status" => "error", "message" => "Invalid data received."]);
        }
        break;

    // DELETE: Remove a program from the catalog
    case 'delete_program':
        $data = json_decode(file_get_contents('php://input'), true);
        if ($data && isset($data['id'])) {
            $stmt = $pdo->prepare("DELETE FROM programs WHERE id=?");
            $stmt->execute([$data['id']]);
            echo json_encode(["status" => "success", "message" => "Program deleted successfully."]);
        } else {
            echo json_encode(["status" => "error", "message" => "Invalid data received."]);
        }
        break;

    // READ: Get all programs
    case 'get_programs':
        $stmt = $pdo->query("SELECT * FROM programs ORDER BY id ASC");
        $programs = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo json_encode(["status" => "success", "data" => $programs]);
        break;

    // AI RECOMMEND (algo 1: subject and course)
    case 'recommend':

        $data = json_decode(file_get_contents('php://input'), true);

        // STEP 1: Receive & Validate Inputs
        $strand = trim($data['strand'] ?? '');
        $math = intval($data['math'] ?? 0);
        $science = intval($data['science'] ?? 0);
        $english = intval($data['english'] ?? 0);

        if (empty($strand)) {
            echo json_encode(["status" => "error", "message" => "Please select your SHS strand."]);
            exit;
        }
        if ($math < 75 || $math > 100 || $science < 75 || $science > 100 || $english < 75 || $english > 100) {
            echo json_encode(["status" => "error", "message" => "Please enter valid grades between 75 and 100."]);
            exit;
        }

        // STEP 2: Fetch All Programs 
        $stmt = $pdo->query("SELECT * FROM programs ORDER BY id ASC");
        $programs = $stmt->fetchAll(PDO::FETCH_ASSOC);

        if (empty($programs)) {
            echo json_encode(["status" => "error", "message" => "No programs found in the database."]);
            exit;
        }

        // HELPER: Normalize strand tags from DB
        function normalizeStrands($strandString)
        {
            $parts = explode(',', $strandString ?? '');
            return array_map(function ($s) {
                return strtoupper(preg_replace('/\s+/', '', trim($s)));
            }, $parts);
        }

        // Normalize the student's strand input the same way
        $studentStrand = strtoupper(preg_replace('/\s+/', '', trim($strand)));

        // STEP 3: LAYER 1 — Categorize Programs into Subject Buckets 
        $mathHeavy = [];
        $scienceHeavy = [];
        $englishHeavy = [];
        $ictHeavy = [];
        $businessHeavy = [];

        $mathKeywords = ['math', 'calculus', 'statistics', 'algebra', 'logic', 'accounting', 'finance', 'computation', 'engineering', 'industrial'];
        $scienceKeywords = ['science', 'biology', 'chemistry', 'physics', 'laboratory', 'research', 'natural', 'psychology', 'social'];
        $englishKeywords = ['communication', 'writing', 'english', 'literature', 'language', 'education', 'elementary', 'secondary', 'teaching', 'linguistics'];
        $ictKeywords = ['programming', 'coding', 'software', 'network', 'database', 'web', 'computer', 'information technology', 'ict', 'system', 'hardware', 'technology', 'diploma'];
        $businessKeywords = ['business', 'management', 'administration', 'hrm', 'human resource', 'marketing', 'entrepreneurship', 'accountancy'];

        foreach ($programs as $program) {
            // Combine skills + title + department for broad keyword matching
            $combined = strtolower(
                ($program['required_skills'] ?? '') . ' ' .
                ($program['title'] ?? '') . ' ' .
                ($program['department'] ?? '')
            );

            $inMath = false;
            $inScience = false;
            $inEnglish = false;
            $inIct = false;
            $inBusiness = false;

            foreach ($mathKeywords as $kw) {
                if (strpos($combined, $kw) !== false) {
                    $inMath = true;
                    break;
                }
            }
            foreach ($scienceKeywords as $kw) {
                if (strpos($combined, $kw) !== false) {
                    $inScience = true;
                    break;
                }
            }
            foreach ($englishKeywords as $kw) {
                if (strpos($combined, $kw) !== false) {
                    $inEnglish = true;
                    break;
                }
            }
            foreach ($ictKeywords as $kw) {
                if (strpos($combined, $kw) !== false) {
                    $inIct = true;
                    break;
                }
            }
            foreach ($businessKeywords as $kw) {
                if (strpos($combined, $kw) !== false) {
                    $inBusiness = true;
                    break;
                }
            }

            if ($inMath)
                $mathHeavy[] = $program;
            if ($inScience)
                $scienceHeavy[] = $program;
            if ($inEnglish)
                $englishHeavy[] = $program;
            if ($inIct)
                $ictHeavy[] = $program;
            if ($inBusiness)
                $businessHeavy[] = $program;
        }

        // HELPER: Filter pool to strand-matched first, then fallbacks 
        function prioritizeByStrand($pool, $studentStrand)
        {
            $matched = [];
            $fallback = [];
            foreach ($pool as $program) {
                $programStrands = normalizeStrands($program['ideal_strand']);
                if (in_array($studentStrand, $programStrands)) {
                    $matched[] = $program;
                } else {
                    $fallback[] = $program;
                }
            }
            return array_merge($matched, $fallback);
        }

        // HELPER: Remove duplicate programs by ID 
        function removeDuplicates($pool)
        {
            $seen = [];
            $result = [];
            foreach ($pool as $p) {
                if (!in_array($p['id'], $seen)) {
                    $seen[] = $p['id'];
                    $result[] = $p;
                }
            }
            return $result;
        }

        // HELPER: Get all programs whose ideal_strand includes a given tag 
        function getByStrandTag($programs, $tag)
        {
            $result = [];
            foreach ($programs as $program) {
                $strands = normalizeStrands($program['ideal_strand']);
                if (in_array($tag, $strands)) {
                    $result[] = $program;
                }
            }
            return $result;
        }

        // STEP 4: ai algo 2 — If/Else Rule Engine 

        $finalPool = [];
        $reason = '';

        if ($studentStrand === 'STEM') {

            if ($math >= 85 && $science >= 85) {
                // Both strong — intersect math + science buckets
                $intersection = [];
                foreach ($mathHeavy as $p) {
                    foreach ($scienceHeavy as $s) {
                        if ($p['id'] === $s['id']) {
                            $intersection[] = $p;
                            break;
                        }
                    }
                }
                $pool = !empty($intersection) ? $intersection : $mathHeavy;
                $pool = prioritizeByStrand($pool, $studentStrand);
                $reason = "Your exceptional Mathematics ({$math}) and Science ({$science}) grades make you a top candidate for highly technical STEM programs.";

            } elseif ($math >= 85) {
                $pool = prioritizeByStrand($mathHeavy, $studentStrand);
                $reason = "Your strong Mathematics grade ({$math}) aligns you well with math-intensive and engineering programs.";

            } elseif ($science >= 85) {
                $pool = prioritizeByStrand($scienceHeavy, $studentStrand);
                $reason = "Your strong Science grade ({$science}) aligns you well with science and research-based programs.";

            } else {
                // Average STEM grades — recommend ICT as most accessible path
                $pool = prioritizeByStrand($ictHeavy, $studentStrand);
                $reason = "Your STEM track combined with your current grades best fits technology and computing programs.";
            }

            $finalPool = removeDuplicates($pool);

        } elseif ($studentStrand === 'ABM') {

            if ($math >= 85) {
                // Strong math ABM — accountancy and business programs
                $pool = array_merge(
                    getByStrandTag($programs, 'ABM'),
                    $mathHeavy
                );
                $reason = "Your strong Mathematics grade ({$math}) and ABM track make you an excellent fit for accountancy and business programs.";

            } else {
                // Average ABM — strand-tagged programs only
                $pool = getByStrandTag($programs, 'ABM');
                $reason = "Your ABM track directly aligns with the entry requirements of business and management programs.";
            }

            $finalPool = removeDuplicates(prioritizeByStrand($pool, $studentStrand));

        } elseif ($studentStrand === 'HUMSS') {

            if ($english >= 85) {
                // Strong english HUMSS — education and communication programs
                $pool = array_merge(
                    getByStrandTag($programs, 'HUMSS'),
                    $englishHeavy
                );
                $reason = "Your excellent English grade ({$english}) and HUMSS track make you highly suited for education and communication programs.";

            } else {
                // Average HUMSS — strand-tagged programs only
                $pool = getByStrandTag($programs, 'HUMSS');
                $reason = "Your HUMSS track aligns with programs in education, humanities, and social sciences.";
            }

            $finalPool = removeDuplicates(prioritizeByStrand($pool, $studentStrand));

        } elseif ($studentStrand === 'TVL-PROGRAMMING' || $studentStrand === 'TVLICT' || $studentStrand === 'ICT') {
            // Catch all TVL-ICT variants
            if ($math >= 80) {
                $pool = array_merge(
                    getByStrandTag($programs, 'ICT'),
                    $ictHeavy
                );
                $reason = "Your TVL-ICT track and Mathematics grade ({$math}) make you a strong candidate for computing and technology programs.";

            } else {
                $pool = getByStrandTag($programs, 'ICT');
                $reason = "Your TVL-ICT background directly prepares you for information technology and computing programs.";
            }

            $finalPool = removeDuplicates(prioritizeByStrand($pool, $studentStrand));

        } elseif ($studentStrand === 'GAS') {

            // General Academic Strand — use general average to decide
            $generalAverage = ($math + $science + $english) / 3;

            if ($generalAverage >= 85) {
                $pool = array_merge(
                    getByStrandTag($programs, 'GAS'),
                    $mathHeavy,
                    $scienceHeavy
                );
                $reason = "Your high general average (" . round($generalAverage, 2) . ") from the General Academic Strand qualifies you for a wide range of programs.";

            } elseif ($generalAverage >= 80) {
                $pool = array_merge(
                    getByStrandTag($programs, 'GAS'),
                    $ictHeavy
                );
                $reason = "Your General Academic Strand profile with a general average of " . round($generalAverage, 2) . " aligns well with technology programs.";

            } else {
                $pool = array_merge(
                    getByStrandTag($programs, 'GAS'),
                    $englishHeavy
                );
                $reason = "Based on your General Academic Strand profile, education and communication programs are a solid pathway.";
            }

            $finalPool = removeDuplicates(prioritizeByStrand($pool, $studentStrand));

        } else {
            // Other / custom strand — general average decides
            $generalAverage = ($math + $science + $english) / 3;

            if ($generalAverage >= 85) {
                $pool = array_merge($mathHeavy, $scienceHeavy);
                $reason = "Your high general average (" . round($generalAverage, 2) . ") qualifies you for competitive technical programs.";

            } elseif ($generalAverage >= 80) {
                $pool = $ictHeavy;
                $reason = "Based on your general average (" . round($generalAverage, 2) . "), technology programs offer a strong pathway.";

            } else {
                $pool = $englishHeavy;
                $reason = "Based on your academic profile, education and communication programs offer a solid pathway forward.";
            }

            $finalPool = removeDuplicates($pool);
        }

        // STEP 5: Final Safety Fallback
        // If rules produced no results at all, return first 3 programs
        if (empty($finalPool)) {
            $finalPool = $programs;
            $reason = "Based on your academic profile, here are the most suitable programs available.";
        }

        // STEP 6: Take Top 3 & Build Response 
        $top3 = array_slice($finalPool, 0, 3);

        $recommendations = [];
        foreach ($top3 as $program) {
            $recommendations[] = [
                "id" => intval($program['id']),
                "title" => $program['title'],
                "code" => $program['course_code'],
                "reason" => $reason
            ];
        }

        // STEP 7: Log Assessment 
        $topCourse = !empty($recommendations) ? $recommendations[0]['title'] : 'Unknown';
        $logStmt = $pdo->prepare("INSERT INTO assessment_history (input_strand, input_math, input_science, input_english, recommended_course) VALUES (?, ?, ?, ?, ?)");
        $logStmt->execute([$strand, $math, $science, $english, $topCourse]);

        // STEP 8: Return 
        echo json_encode(["status" => "success", "data" => $recommendations]);
        break;

    // Log assessment standalone
    case 'log_assessment':
        $data = json_decode(file_get_contents('php://input'), true);
        if ($data) {
            $stmt = $pdo->prepare("INSERT INTO assessment_history (input_strand, input_math, input_science, input_english, recommended_course) VALUES (?, ?, ?, ?, ?)");
            $stmt->execute([
                $data['strand'],
                $data['math'],
                $data['science'],
                $data['english'],
                $data['top_course']
            ]);
            echo json_encode(["status" => "success", "message" => "Assessment logged anonymously."]);
        } else {
            echo json_encode(["status" => "error", "message" => "Invalid data received."]);
        }
        break;

    // Default fallback
    default:
        echo json_encode(["status" => "error", "message" => "Invalid action requested."]);
        break;
}
?>