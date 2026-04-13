<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('verify_events', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->string('license_id');
            $table->foreign('license_id')->references('id')->on('licenses')->onDelete('cascade');
            $table->string('machine_id', 128)->nullable();
            $table->string('os', 32)->nullable();
            $table->string('os_version', 64)->nullable();
            $table->string('env', 32)->nullable();
            $table->string('daemon_version', 32)->nullable();
            $table->integer('uptime_hours')->nullable();
            $table->string('tool_calls_bucket', 16)->nullable();
            $table->jsonb('active_sources')->nullable();
            $table->boolean('extended')->default(false);
            $table->string('ip', 45)->nullable();
            $table->jsonb('browsers_used')->nullable();
            $table->jsonb('tool_call_breakdown')->nullable();
            $table->string('ip_country', 8)->nullable();
            $table->timestamp('created_at');
            $table->index(['license_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('verify_events');
    }
};
