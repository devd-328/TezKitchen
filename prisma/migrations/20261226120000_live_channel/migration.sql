-- Lets a screen listen to its own branch's live messages, and nothing else. The branch comes from the
-- token our API signs. There is no rule for sending, so browsers can't send messages.
-- Only Supabase has the "realtime" schema, so other databases, such as the test one, skip this.
DO $migration$
BEGIN
  IF to_regclass('realtime.messages') IS NOT NULL THEN
    CREATE POLICY "Staff listen to their own branch" ON realtime.messages FOR SELECT TO authenticated
      USING (
        extension = 'broadcast'
        AND (SELECT realtime.topic()) = 'branch:' || (current_setting('request.jwt.claims', true)::json ->> 'branch_id')
      );
  END IF;
END
$migration$;
