<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('verify_events', function (Blueprint $table) {
            $table->text('tool_calls_bucket')->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('verify_events', function (Blueprint $table) {
            $table->string('tool_calls_bucket', 16)->nullable()->change();
        });
    }
};
