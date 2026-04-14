<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('licenses', function (Blueprint $table) {
            $table->string('id', 26)->primary();
            $table->foreignUlid('user_id')->constrained()->cascadeOnDelete();
            $table->string('email');
            $table->string('tier', 16)->default('pro');
            $table->string('machine_id')->nullable();
            $table->string('stripe_customer_id')->nullable();
            $table->string('stripe_subscription_id')->nullable();
            $table->timestampTz('expires_at')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->timestamp('past_due_since')->nullable();
            $table->timestamp('expiry_warning_sent_at')->nullable();
            $table->timestamp('activated_at')->nullable();
            $table->timestamp('last_verified_at')->nullable();
            $table->timestamps();

            $table->index('email');
            $table->index('stripe_subscription_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('licenses');
    }
};
