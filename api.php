<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

function respond(array $payload, int $status = 200): never
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

function requestData(): array
{
    $data = json_decode(file_get_contents('php://input'), true);

    if (!is_array($data)) {
        respond(['error' => 'Invalid JSON request body.'], 400);
    }

    return $data;
}

function requiredId(mixed $value): int
{
    $id = filter_var($value, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);

    if ($id === false) {
        respond(['error' => 'A valid contact ID is required.'], 400);
    }

    return $id;
}

function stringField(array $data, string $field): string
{
    $value = $data[$field] ?? '';

    if (!is_string($value)) {
        respond(['error' => 'Contact details must be sent as text.'], 422);
    }

    return trim($value);
}

function validatedContact(array $data): array
{
    $contact = [
        'name' => stringField($data, 'name'),
        'email' => stringField($data, 'email'),
        'company' => stringField($data, 'company'),
        'phone' => stringField($data, 'phone'),
        'notes' => stringField($data, 'notes'),
    ];

    if ($contact['name'] === '' || mb_strlen($contact['name'], 'UTF-8') > 120) {
        respond(['error' => 'Name is required and must be 120 characters or fewer.'], 422);
    }
    if ($contact['email'] === '' || mb_strlen($contact['email'], 'UTF-8') > 190 ||
        filter_var($contact['email'], FILTER_VALIDATE_EMAIL) === false) {
        respond(['error' => 'Enter a valid email address (190 characters or fewer).'], 422);
    }
    if (mb_strlen($contact['company'], 'UTF-8') > 120 ||
        mb_strlen($contact['phone'], 'UTF-8') > 40 ||
        mb_strlen($contact['notes'], 'UTF-8') > 10000) {
        respond(['error' => 'Company, phone, or notes exceed the allowed length.'], 422);
    }

    return $contact;
}

try {
    require_once __DIR__ . '/database.php';
    $connection = databaseConnection();
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

    if ($method === 'GET') {
        $statement = $connection->query(
            'SELECT id, name, email, company, phone, notes FROM contacts ORDER BY created_at DESC, id DESC'
        );
        respond(['contacts' => $statement->fetchAll()]);
    }

    if ($method === 'POST') {
        $contact = validatedContact(requestData());
        $statement = $connection->prepare(
            'INSERT INTO contacts (name, email, company, phone, notes)
             VALUES (:name, :email, :company, :phone, :notes)'
        );
        $statement->execute($contact);
        $contact['id'] = (int) $connection->lastInsertId();
        respond(['contact' => $contact], 201);
    }

    if ($method === 'PUT') {
        $data = requestData();
        $id = requiredId($data['id'] ?? null);
        $contact = validatedContact($data);
        $statement = $connection->prepare(
            'UPDATE contacts
             SET name = :name, email = :email, company = :company, phone = :phone, notes = :notes
             WHERE id = :id'
        );
        $statement->execute([...$contact, 'id' => $id]);

        if ($statement->rowCount() === 0) {
            $exists = $connection->prepare('SELECT 1 FROM contacts WHERE id = :id');
            $exists->execute(['id' => $id]);

            if (!$exists->fetchColumn()) {
                respond(['error' => 'Contact not found.'], 404);
            }
        }

        $contact['id'] = $id;
        respond(['contact' => $contact]);
    }

    if ($method === 'DELETE') {
        $data = requestData();
        $id = requiredId($data['id'] ?? null);
        $statement = $connection->prepare('DELETE FROM contacts WHERE id = :id');
        $statement->execute(['id' => $id]);

        if ($statement->rowCount() === 0) {
            respond(['error' => 'Contact not found.'], 404);
        }

        respond(['message' => 'Contact deleted.']);
    }

    header('Allow: GET, POST, PUT, DELETE');
    respond(['error' => 'Method not allowed.'], 405);
} catch (PDOException $error) {
    error_log($error->getMessage());
    respond(['error' => 'The database request failed. Check the database setup and try again.'], 500);
}
