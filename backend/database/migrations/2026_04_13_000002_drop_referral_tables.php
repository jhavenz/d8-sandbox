<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::dropIfExists('referrals');

        $columnsToDrop = array_filter(
            ['referral_code', 'referred_by_user_id', 'referral_discount_used_at'],
            fn (string $col) => Schema::hasColumn('users', $col),
        );

        if ($columnsToDrop) {
            Schema::table('users', function (Blueprint $table) use ($columnsToDrop) {
                $table->dropColumn($columnsToDrop);
            });
        }
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('referral_code')->nullable()->unique()->after('email_verified_at');
            $table->foreignUlid('referred_by_user_id')->nullable()->constrained('users')->nullOnDelete()->after('referral_code');
            $table->timestamp('referral_discount_used_at')->nullable()->after('referred_by_user_id');
        });

        Schema::create('referrals', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('referrer_user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignUlid('referred_user_id')->constrained('users')->cascadeOnDelete();
            $table->string('status', 32)->default('pending');
            $table->boolean('credit_applied')->default(false);
            $table->timestamps();
            $table->unique(['referrer_user_id', 'referred_user_id']);
        });
    }
};
