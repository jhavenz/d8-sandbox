<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Drop the single-device binding columns from licenses.
        // machine_id and activated_at tracked first-device binding in the old
        // single-device model. Unlimited devices is now the product model;
        // device tracking is handled exclusively via machine_pings.
        Schema::table('licenses', function (Blueprint $table) {
            $table->dropColumn(['machine_id', 'activated_at']);
        });

        // Drop the license_reassignments table entirely.
        // Reassignment rate-limiting was a workaround for the single-device model.
        // With unlimited devices, deactivation and reassignment are meaningless.
        Schema::dropIfExists('license_reassignments');
    }

    public function down(): void
    {
        Schema::table('licenses', function (Blueprint $table) {
            $table->string('machine_id')->nullable()->after('tier');
            $table->timestamp('activated_at')->nullable();
        });

        Schema::create('license_reassignments', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->string('license_id', 26);
            $table->string('machine_id')->nullable();
            $table->timestamp('reassigned_at')->useCurrent();

            $table->foreign('license_id')
                ->references('id')
                ->on('licenses')
                ->cascadeOnDelete();

            $table->index(['license_id', 'reassigned_at']);
        });
    }
};
