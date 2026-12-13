<?php

namespace Database\Seeders;
use Illuminate\Database\Seeder;
use App\Models\Category;
use App\Models\Product;

class DemoSeeder extends Seeder
{
    public function run(): void
    {
        $category = Category::create([
            'name' => 'Electronics',
            'description' => 'Electronic products'
        ]);

        Product::create([
            'category_id' => $category->id,
            'name' => 'Wireless Mouse',
            'price' => 10,
            'stock' => 20,
            'image' => 'https://images.unsplash.com/photo-1527814050087-3793815479db?w=500'
        ]);

        Product::create([
            'category_id' => $category->id,
            'name' => 'Mechanical Keyboard',
            'price' => 25,
            'stock' => 15,
            'image' => 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=500'
        ]);

        Product::create([
            'category_id' => $category->id,
            'name' => 'Headphones',
            'price' => 35,
            'stock' => 10,
            'image' => 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500'
        ]);

        Product::create([
            'category_id' => $category->id,
            'name' => 'Smart Watch',
            'price' => 50,
            'stock' => 8,
            'image' => 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500'
        ]);
    }
}