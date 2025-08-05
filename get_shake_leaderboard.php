<?php
header('Content-Type: application/json');

// Load API URL from config
require_once 'config.php';

$googleAppsScriptURL = GOOGLE_APPS_SCRIPT_URL;
echo file_get_contents($googleAppsScriptURL);
