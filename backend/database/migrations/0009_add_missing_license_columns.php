<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('licenses', function (Blueprint $table) {
            if (! Schema::hasColumn('licenses', 'tier')) {
                $table->string('tier', 16)->nullable()->after('email');
            }
            if (! Schema::hasColumn('licenses', 'past_due_since')) {
                $table->timestamp('past_due_since')->nullable()->after('cancelled_at');
            }
            if (! Schema::hasColumn('licenses', 'expiry_warning_sent_at')) {
                $table->timestamp('expiry_warning_sent_at')->nullable()->after('past_due_since');
            }
        });

        // Backfill tier from the license key prefix: f_ = free, k_ = pro.
        DB::statement("UPDATE licenses SET tier = CASE WHEN id LIKE 'f_%' THEN 'free' ELSE 'pro' END WHERE tier IS NULL");

        Schema::table('licenses', function (Blueprint $table) {
            $table->string('tier', 16)->nullable(false)->default('pro')->change();
        });
    }

    public function down(): void
    {
        Schema::table('licenses', function (Blueprint $table) {
            $table->dropColumn(['tier', 'past_due_since', 'expiry_warning_sent_at']);
        });
    }
};
