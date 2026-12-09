<?php
/*
 * Copy this file to the folder ABOVE public_html (for example /home/teposcloudco/)
 * and name it teposcloud-config.php. Fill in the real values there.
 * Never put the real file inside public_html or in the Git repository.
 */
return [
    'smtp' => [
        'host' => 'smtp.office365.com',
        'port' => 587,
        'username' => 'noreply@example.co.uk',
        'password' => 'replace-with-smtp-password',
        'encryption' => 'tls', // 'tls' for port 587 (STARTTLS), 'ssl' for port 465
        'from_address' => 'noreply@example.co.uk',
        'from_name' => 'TEPOSCloud Website',
    ],
    'recaptcha' => [
        'secret_key' => 'replace-with-recaptcha-secret',
        'minimum_score' => 0.5,
        'action' => 'demo_request',
        'allowed_hostnames' => ['teposcloud.co.uk', 'www.teposcloud.co.uk'],
    ],
    'recipient' => ['address' => 'info@example.co.uk', 'name' => 'TEPOSCloud Website'],
    'copy' => ['address' => '', 'name' => ''],
];
