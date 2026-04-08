<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('referrals', function (Blueprint $table) {
            $table->char('id', 26)->primary();
            $table->char('referrer_user_id', 26)->index();
            $table->char('referee_user_id', 26)->index();

            // Checkout session ID from checkout.session.completed.
            // UNIQUE enforces idempotency: a duplicate webhook delivery cannot
            // insert a second reward record for the same purchase.
            $table->string('stripe_event_key', 64)->unique();

            $table->enum('status', ['hold', 'completed', 'reversed'])->default('hold');
            $table->timestamp('hold_until');
            $table->timestamp('referrer_credited_at')->nullable();
            $table->timestamps();

            $table->foreign('referrer_user_id')->references('id')->on('users')->cascadeOnDelete();
            $table->foreign('referee_user_id')->references('id')->on('users')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('referrals');
    }
};
