<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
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

    public function down(): void
    {
        Schema::dropIfExists('license_reassignments');
    }
};
