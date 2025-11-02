# 🎯 DEPLOYMENT GUIDE - Darts Tournament Manager

## Quick Deploy to Vercel (5 minutes)

### Step 1: Get the code on GitHub

1. Go to: https://github.com/new
2. Create a new repository named: `darts-tournament`
3. **DO NOT** initialize with README or .gitignore
4. Copy the repository URL

### Step 2: Upload your code

You have two options:

#### OPTION A: Use GitHub Desktop (Easiest for Windows)
1. Download GitHub Desktop: https://desktop.github.com/
2. Sign in with your GitHub account
3. Click "Add" → "Create New Repository"
4. Choose a folder on your computer
5. Copy all project files there
6. Commit and push to GitHub

#### OPTION B: Use Git Command Line
```bash
# In your project folder:
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin YOUR_GITHUB_URL
git push -u origin main
```

### Step 3: Deploy to Vercel

1. Go to: https://vercel.com/signup
2. Sign up with your GitHub account (free)
3. Click "New Project"
4. Import your `darts-tournament` repository
5. **IMPORTANT:** Add environment variables:
   - Click "Environment Variables"
   - Add these (from your .env file):
     - `VITE_SUPABASE_URL` = (your value)
     - `VITE_SUPABASE_ANON_KEY` = (your value)
6. Click "Deploy"
7. Wait 2 minutes - done!

### Your Environment Variables

Copy these values when setting up Vercel:
```
VITE_SUPABASE_URL=https://bqglfdnyswuuqjmmiwze.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJxZ2xmZG55c3d1dXFqbW1pd3plIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzA1NDAxNzksImV4cCI6MjA0NjExNjE3OX0.K2j2KHlE86Q_I2A_6hB5JLnmxkMVaDSR2vwNcMgn4Gc
```

## What You'll Get

- Live URL like: `https://darts-tournament-xxx.vercel.app`
- Automatic updates when you push to GitHub
- Free hosting forever
- Works on all devices

## Need Help?

If stuck, just reply with the error message and I'll help!
