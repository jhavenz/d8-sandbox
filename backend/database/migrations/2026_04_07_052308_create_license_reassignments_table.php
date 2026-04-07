<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Audit log + rate-limit ledger for device reassignments. Every time
        // a user deactivates a license from the dashboard, we insert a row
        // here and count rows within the rolling window to enforce the
        // per-license reassignment limit. Old rows are retained for audit
        // (see .aimind/post-v1-todo.md for the eventual prune job).
        Schema::create('license_reassignments', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->string('license_id', 26);
            $table->string('machine_id')->nullable();
            $table->timestamp('reassigned_at')->useCurrent();

            $table->foreign('license_id')
                ->references('id')
                ->on('licenses')
                ->cascadeOnDelete();

            // Covering index for the rolling-window count query.
            $table->index(['license_id', 'reassigned_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('license_reassignments');
    }
};
