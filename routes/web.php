<?php

use App\Http\Controllers\ExpenseController;
use App\Http\Controllers\GroupController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('welcome');
})->name('home');

Route::get('/groups', [GroupController::class, 'index'])->name('groups.index');
Route::post('/groups', [GroupController::class, 'store'])->name('groups.store');
Route::get('/groups/{shareToken}', [GroupController::class, 'show'])->name('groups.show');
Route::delete('/groups/{shareToken}', [GroupController::class, 'destroy'])->name('groups.destroy');

// Member management routes
Route::post('/groups/{shareToken}/join', [GroupController::class, 'join'])->name('groups.join');
Route::get('/groups/{shareToken}/members', [GroupController::class, 'members'])->name('groups.members');
Route::get('/groups/{shareToken}/balances', [GroupController::class, 'balances'])->name('groups.balances');

// Expense management routes
Route::get('/groups/{shareToken}/expenses', [ExpenseController::class, 'index'])->name('expenses.index');
Route::post('/groups/{shareToken}/expenses', [ExpenseController::class, 'store'])->name('expenses.store');
Route::patch('/groups/{shareToken}/expenses/{id}', [ExpenseController::class, 'update'])->name('expenses.update');
Route::delete('/groups/{shareToken}/expenses/{id}', [ExpenseController::class, 'destroy'])->name('expenses.destroy');
