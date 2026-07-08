CREATE POLICY "Allow public read on settings" ON public.settings FOR SELECT TO anon USING (true);
CREATE POLICY "Allow public insert on settings" ON public.settings FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Allow public update on settings" ON public.settings FOR UPDATE TO anon USING (true) WITH CHECK (true);