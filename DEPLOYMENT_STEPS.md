# Deployment Steps for Performance Optimization

## For New Installations

1. **Update your database schema:**
   ```bash
   # Run the full schema.sql which includes the questions field
   # Via Supabase Dashboard:
   # - Go to SQL Editor
   # - Copy contents of supabase/schema.sql
   # - Run the query
   ```

2. **Deploy the code:**
   ```bash
   git add .
   git commit -m "Add instant slide navigation optimization"
   git push
   ```

3. **Test:**
   - Create a new session (will take ~10-15 seconds to pre-generate all questions)
   - Navigate between slides - should be instant!

## For Existing Installations (Migration)

### Step 1: Apply Database Migration

**Option A: Via Supabase Dashboard (Recommended for simplicity)**

1. Open your Supabase project dashboard
2. Go to **SQL Editor**
3. Copy the contents of `supabase/migrations/add_questions_field.sql`
4. Paste and run the query
5. Verify the migration succeeded (no errors)

**Option B: Via Supabase CLI**

```bash
# 1. Create migration file
supabase migration new add_questions_field

# 2. Copy the contents from supabase/migrations/add_questions_field.sql
#    to the newly created migration file

# 3. Apply migration
supabase db push

# 4. Verify migration
supabase db diff
```

### Step 2: Deploy Code Changes

```bash
# Commit and push all changes
git add .
git commit -m "Optimize slide navigation with pre-generated questions"
git push

# If using Vercel/Netlify/etc, the deployment will trigger automatically
# Otherwise, deploy manually to your hosting provider
```

### Step 3: Test the Changes

1. **Create a new session** (old sessions won't have cached questions)
2. **Verify instant navigation:**
   - Click on different slides in the sidebar
   - Navigation should be near-instant (<200ms)
   - Check browser Network tab - navigation requests should be fast
3. **Check terminal logs:**
   - During session creation: Should see "Pre-generating questions for all 10 slides..."
   - During navigation: Should NOT see any LLM-related messages

### Step 4: Clean Up Old Sessions (Optional)

Old sessions without the `questions` field will show an error when trying to navigate. Users can simply create a new session. If you want to migrate old sessions:

```sql
-- Optional: Delete old sessions to force users to create new ones
-- WARNING: This will delete all existing sessions!
DELETE FROM public.deck_sessions 
WHERE questions IS NULL OR questions = '{}'::jsonb;
```

## Rollback Plan (If Needed)

If something goes wrong, you can rollback:

1. **Revert code changes:**
   ```bash
   git revert HEAD
   git push
   ```

2. **Optionally remove the questions column:**
   ```sql
   ALTER TABLE public.deck_sessions DROP COLUMN IF EXISTS questions;
   ```

## Verification Checklist

- [ ] Database migration applied successfully
- [ ] Code deployed to production
- [ ] New sessions can be created
- [ ] Slide navigation is instant (<200ms)
- [ ] No errors in browser console
- [ ] No errors in server logs
- [ ] Questions are displayed correctly for each slide
- [ ] Form submissions still work

## Monitoring

After deployment, monitor:

1. **Session creation time:** Should be ~10-15 seconds (one-time cost)
2. **Navigation performance:** Should be <200ms
3. **Error rates:** Check for any new errors
4. **User feedback:** Users should notice the improved speed

## Troubleshooting

### Issue: "Question not found for this slide"
**Cause:** Old session without cached questions  
**Solution:** Create a new session

### Issue: Session creation is very slow (>30s)
**Cause:** OpenAI API rate limits or slow responses  
**Solution:** This is expected on first use, questions are pre-generated. Consider implementing progressive loading (future enhancement)

### Issue: Navigation still slow
**Cause:** Check if migration was applied correctly  
**Solution:** Verify `questions` column exists: `SELECT questions FROM deck_sessions LIMIT 1;`

## Performance Metrics

Expected improvements:

| Metric | Before | After | Improvement |
|--------|--------|-------|-------------|
| Session creation | 2-4s | 10-15s | -5x (one-time) |
| Slide navigation | 1.5-2.8s | 50-200ms | **95% faster** |
| User perceived speed | Slow | Instant | ✨ |

## Next Steps

After successful deployment:

1. Monitor user feedback
2. Consider implementing progressive question generation (generate first question immediately, others in background)
3. Add analytics to track navigation patterns
4. Consider adding question regeneration feature
