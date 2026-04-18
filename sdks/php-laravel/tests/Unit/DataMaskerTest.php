<?php

declare(strict_types=1);

use Daemon8\Laravel\Support\DataMasker;

test('masks top-level password fields', function () {
    $masked = DataMasker::mask(
        ['email' => 'alice@example.com', 'password' => 'hunter2'],
        ['password']
    );

    expect($masked['email'])->toBe('alice@example.com')
        ->and($masked['password'])->toBe('[masked]');
});

test('masks nested fields recursively', function () {
    $masked = DataMasker::mask(
        ['user' => ['name' => 'Alice', 'token' => 'abc'], 'meta' => ['secret' => 'shh']],
        ['token', 'secret']
    );

    expect($masked['user']['name'])->toBe('Alice')
        ->and($masked['user']['token'])->toBe('[masked]')
        ->and($masked['meta']['secret'])->toBe('[masked]');
});

test('masking is case-insensitive', function () {
    $masked = DataMasker::mask(['Password' => 'x', 'API_KEY' => 'y'], ['password', 'api_key']);
    expect($masked['Password'])->toBe('[masked]')->and($masked['API_KEY'])->toBe('[masked]');
});

test('preserves non-sensitive keys unchanged', function () {
    $input = ['name' => 'Alice', 'age' => 30, 'nested' => ['safe' => true]];
    $masked = DataMasker::mask($input, ['password']);
    expect($masked)->toBe($input);
});

test('maskHeaders replaces matched header values', function () {
    $headers = ['Authorization' => 'Bearer xxx', 'Content-Type' => 'application/json'];
    $masked = DataMasker::maskHeaders($headers, ['authorization']);
    expect($masked['Authorization'])->toBe('[masked]')
        ->and($masked['Content-Type'])->toBe('application/json');
});

test('returns original array when field list is empty', function () {
    $input = ['password' => 'x'];
    expect(DataMasker::mask($input, []))->toBe($input);
});
