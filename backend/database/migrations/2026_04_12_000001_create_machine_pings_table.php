<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('machine_pings', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->string('license_id');
            $table->foreign('license_id')->references('id')->on('licenses')->onDelete('cascade');
            $table->string('machine_id', 128);
            $table->string('os', 32)->nullable();
            $table->string('env', 32)->nullable();
            $table->string('os_version', 64)->nullable();
            $table->string('daemon_version', 32)->nullable();
            $table->string('ip_country', 8)->nullable();
            $table->timestamp('last_seen_at');
            $table->unique(['license_id', 'machine_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('machine_pings');
    }
};
