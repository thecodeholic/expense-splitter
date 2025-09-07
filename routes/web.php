<?php

use App\Http\Controllers\GroupController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('welcome');
})->name('home');

Route::post('/groups', [GroupController::class, 'store'])->name('groups.store');
Route::get('/groups/{shareToken}', [GroupController::class, 'show'])->name('groups.show');
Route::delete('/groups/{shareToken}', [GroupController::class, 'destroy'])->name('groups.destroy');

// Member management routes
Route::post('/groups/{shareToken}/join', [GroupController::class, 'join'])->name('groups.join');
Route::get('/groups/{shareToken}/members', [GroupController::class, 'members'])->name('groups.members');
