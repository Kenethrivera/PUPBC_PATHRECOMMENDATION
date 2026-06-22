<?php
// Set headers to always output JSON data
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *"); 
header("Access-Control-Allow-Methods: POST, GET, OPTIONS");

// Database configuration
$host = 'localhost';
$db   = 'pupbc_pathfinder';
$user = 'root'; // Default XAMPP username
$pass = '';     // Default XAMPP password is empty

// Connect to the database using PDO
try {
    $pdo = new PDO("mysql:host=$host;dbname=$db;charset=utf8mb4", $user, $pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch (\PDOException $e) {
    echo json_encode(["status" => "error", "message" => "Database connection failed"]);
    exit;
}

// Determine which action the JavaScript is requesting
$action = $_GET['action'] ?? $_POST['action'] ?? '';

switch ($action) {
// ----------------------------------------------------
    // CREATE: Add a brand new program
    // ----------------------------------------------------
    case 'add_program':
        $data = json_decode(file_get_contents('php://input'), true);
        if($data) {
            $stmt = $pdo->prepare("INSERT INTO programs (course_code, title, department, description, required_skills, ideal_strand, board_exam) VALUES (?, ?, ?, ?, ?, ?, ?)");
            $stmt->execute([
                $data['code'], $data['title'], $data['dept'], $data['desc'], $data['skills'], $data['strand'], $data['board']
            ]);
            echo json_encode(["status" => "success", "message" => "Program added successfully."]);
        }
        break;

    // ----------------------------------------------------
    // UPDATE: Edit an existing program
    // ----------------------------------------------------
    case 'update_program':
        $data = json_decode(file_get_contents('php://input'), true);
        if($data && isset($data['id'])) {
            $stmt = $pdo->prepare("UPDATE programs SET course_code=?, title=?, department=?, description=?, required_skills=?, ideal_strand=?, board_exam=? WHERE id=?");
            $stmt->execute([
                $data['code'], $data['title'], $data['dept'], $data['desc'], $data['skills'], $data['strand'], $data['board'], $data['id']
            ]);
            echo json_encode(["status" => "success", "message" => "Program updated successfully."]);
        }
        break;

    // ----------------------------------------------------
    // DELETE: Remove a program from the catalog
    // ----------------------------------------------------
    case 'delete_program':
        $data = json_decode(file_get_contents('php://input'), true);
        if($data && isset($data['id'])) {
            $stmt = $pdo->prepare("DELETE FROM programs WHERE id=?");
            $stmt->execute([$data['id']]);
            echo json_encode(["status" => "success", "message" => "Program deleted successfully."]);
        }
        break;
    // ----------------------------------------------------
    // READ: Get all programs for the Student & Admin Pages
    // ----------------------------------------------------
    case 'get_programs':
        $stmt = $pdo->query("SELECT * FROM programs");
        $programs = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo json_encode(["status" => "success", "data" => $programs]);
        break;

    // ----------------------------------------------------
    // CREATE: Log the anonymous student assessment
    // ----------------------------------------------------
    case 'log_assessment':
        // Get the JSON payload sent by JavaScript
        $data = json_decode(file_get_contents('php://input'), true);
        
        if($data) {
            $stmt = $pdo->prepare("INSERT INTO assessment_history (input_strand, input_math, input_science, input_english, recommended_course) VALUES (?, ?, ?, ?, ?)");
            $stmt->execute([
                $data['strand'], 
                $data['math'], 
                $data['science'], 
                $data['english'], 
                $data['top_course']
            ]);
            echo json_encode(["status" => "success", "message" => "Assessment logged anonymously."]);
        }
        break;

    // ----------------------------------------------------
    // Default fallback
    // ----------------------------------------------------
    default:
        echo json_encode(["status" => "error", "message" => "Invalid action requested."]);
        break;
}
?>