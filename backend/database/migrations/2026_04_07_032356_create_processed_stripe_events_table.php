<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Idempotency log for Stripe webhook events. Stripe retries on any
        // non-2xx response and may also redeliver on success due to network
        // hiccups. The webhook handler inserts a row here inside the same
        // transaction as the license mutation; a duplicate event hits the
        // primary key and the handler short-circuits with 200.
        Schema::create('processed_stripe_events', function (Blueprint $table) {
            $table->string('event_id')->primary();
            $table->string('type');
            $table->timestamp('processed_at')->useCurrent();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('processed_stripe_events');
    }
};
