<?php

return [
    'license_private_key' => env('DAEMON8_LICENSE_PRIVATE_KEY'),
    'license_key_v' => (int) env('DAEMON8_LICENSE_KEY_V', 1),
    'site_url' => env('SITE_URL', 'https://daemon8.ai'),
    'token_validity_hours' => (int) env('DAEMON8_TOKEN_VALIDITY_HOURS', 48),
];
