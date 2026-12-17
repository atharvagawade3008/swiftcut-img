-- Private storage bucket for temporary processed results.
-- The server uploads/reads through the service role key, which bypasses RLS.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('snapcut-results', 'snapcut-results', false, 20971520, array['image/png'])
on conflict (id) do nothing;

-- Users may only read their own folder (<user_id>/<job_id>.png).
create policy "Users read own results"
on storage.objects for select to authenticated
using (bucket_id = 'snapcut-results' and (storage.foldername(name))[1] = auth.uid()::text);
