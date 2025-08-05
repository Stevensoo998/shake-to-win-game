<?php
header('Content-Type: application/json');

require_once 'config.php';

$apiKey = GOOGLE_API_KEY;
$googleAppsScriptURL = GOOGLE_APPS_SCRIPT_URL;

$data = json_decode(file_get_contents('php://input'), true);

$postData = http_build_query([
  'name'  => $data['name'],
  'phone' => $data['phone'],
  'score' => $data['score']
]);

$opts = [
  'http' => [
    'method'  => 'POST',
    'header'  => "Content-Type: application/x-www-form-urlencoded\r\n",
    'content' => $postData
  ]
];

$context = stream_context_create($opts);
$response = file_get_contents($googleAppsScriptURL, false, $context);

echo $response;
