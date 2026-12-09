-- Moves each option's explanation into the box under that option (task 36.9).
-- Run once in the Supabase SQL Editor. Each question gets a new version (a minor edit,
-- credited to the site's admin), so it shows in the question's history and can be restored.
-- A question edited since these changes were prepared is skipped, not overwritten.
-- The result lists what happened to each question.

begin;

create temporary table move_results (question_id text, result text) on commit drop;

create function pg_temp.move_reasons(p_id text, p_expected text, p_patch jsonb) returns void
language plpgsql as $f$
declare
  row record;
  v integer;
begin
  select content, version into row from public.bank_questions where id = p_id;
  if row is null then
    insert into move_results values (p_id, 'skipped: not in the database');
  elsif row.content->>'explanation' is distinct from p_expected then
    insert into move_results values (p_id, 'skipped: edited since these changes were prepared');
  else
    v := public.save_question(p_id, row.content || p_patch, $t$Moved each option's explanation into the box under that option$t$, 'site', true, '[]'::jsonb, row.version);
    insert into move_results values (p_id, 'updated to version ' || v);
  end if;
end;
$f$;

-- Act as the site's admin: save_question takes the signed-in person from these settings.
do $$
declare
  admins uuid[] := array(select id from public.profiles where role = 'admin');
begin
  if cardinality(admins) <> 1 then
    raise exception 'Expected exactly one admin account, found %', cardinality(admins);
  end if;
  perform set_config('request.jwt.claims',
    json_build_object('sub', admins[1], 'role', 'authenticated')::text, true);
end $$;

do $$
begin
  perform pg_temp.move_reasons($t$cardiovascular-1l97mn$t$, $t$\correct is correct because this is atrial flutter

Only ventricular fibrillation and pulseless ventricular tachycardia are shockable rhythms.$t$, $t${"explanation":"Only ventricular fibrillation and pulseless ventricular tachycardia are shockable rhythms.","option_explanations":{"A":"\\correct is correct because this is atrial flutter"}}$t$::jsonb);
  perform pg_temp.move_reasons($t$cardiovascular-pbg41a$t$, $t$\correct is correct because antihistamines are not generally prescribed in HFrEF.

All the other four options for the four pillars of prescribing in cases of heart failure with reduced ejection fraction.$t$, $t${"explanation":"All the other four options for the four pillars of prescribing in cases of heart failure with reduced ejection fraction.","option_explanations":{"B":"\\correct is correct because antihistamines are not generally prescribed in HFrEF."}}$t$::jsonb);
  perform pg_temp.move_reasons($t$copd-eeet0l$t$, $t$NICE guidance recommends the basics of COPD care (smoking cessation, vaccinations, pulmonary rehab, and inhaler technique) before stepping up inhaled therapy. This man has had all of these and is still limited by breathlessness on a short-acting bronchodilator.

The next step depends on whether he has asthmatic features or features suggesting steroid responsiveness. He has none of these, so the guideline says to offer LABA + LAMA.

\answerA (triple therapy) comes later. NICE reserves it for people who, despite treatment, have day-to-day symptoms that adversely impact quality of life, or 1 severe or 2 moderate exacerbations within a year. 

\answerC (LABA + ICS) would be correct for patients with asthmatic or steroid-responsive features.

\answerD (theophylline) is only used after a trial of long-acting bronchodilators, or in people who can't use inhalers.

\answerE (azithromycin) is considered for people who don't smoke and keep having exacerbations despite optimised treatment. This man has had none.$t$, $t${"explanation":"NICE guidance recommends the basics of COPD care (smoking cessation, vaccinations, pulmonary rehab, and inhaler technique) before stepping up inhaled therapy. This man has had all of these and is still limited by breathlessness on a short-acting bronchodilator.\n\nThe next step depends on whether he has asthmatic features or features suggesting steroid responsiveness. He has none of these, so the guideline says to offer LABA + LAMA.","option_explanations":{"A":"\\answerA (triple therapy) comes later. NICE reserves it for people who, despite treatment, have day-to-day symptoms that adversely impact quality of life, or 1 severe or 2 moderate exacerbations within a year.","C":"\\answerC (LABA + ICS) would be correct for patients with asthmatic or steroid-responsive features.","D":"\\answerD (theophylline) is only used after a trial of long-acting bronchodilators, or in people who can't use inhalers.","E":"\\answerE (azithromycin) is considered for people who don't smoke and keep having exacerbations despite optimised treatment. This man has had none."}}$t$::jsonb);
  perform pg_temp.move_reasons($t$dehydration-qzit99$t$, $t$\correct is correct because isotonic saline has the same osmolarity as plasma, so water doesn't move into or out of cells and intracellular fluid volume stays the same. The infused fluid stays in the extracellular compartment and spreads between plasma and interstitial fluid roughly in proportion to their volumes (about 1:3). So about a quarter of the 500 mL, roughly 125 mL, stays in the circulation, and about 375 mL moves into the interstitial space.

\answerD is wrong because it assumes all the infused fluid stays in the blood vessels. That's only true for a moment before the fluid redistributes.

\answerA is wrong because it is roughly what happens with 5% dextrose. Once the glucose is metabolised, it acts like free water and spreads through total body water. About two-thirds (roughly 330 mL) ends up inside cells, and only about a twelfth (roughly 40 mL) stays in the plasma.

\answerB is wrong because this is the pattern for hypertonic saline, which draws water out of cells.

\answerE is wrong because the isotonic saline has no osmotic gradient to enter the intracellular fluid.$t$, $t${"explanation":"","option_explanations":{"A":"\\answerA is wrong because it is roughly what happens with 5% dextrose. Once the glucose is metabolised, it acts like free water and spreads through total body water. About two-thirds (roughly 330 mL) ends up inside cells, and only about a twelfth (roughly 40 mL) stays in the plasma.","B":"\\answerB is wrong because this is the pattern for hypertonic saline, which draws water out of cells.","C":"\\correct is correct because isotonic saline has the same osmolarity as plasma, so water doesn't move into or out of cells and intracellular fluid volume stays the same. The infused fluid stays in the extracellular compartment and spreads between plasma and interstitial fluid roughly in proportion to their volumes (about 1:3). So about a quarter of the 500 mL, roughly 125 mL, stays in the circulation, and about 375 mL moves into the interstitial space.","D":"\\answerD is wrong because it assumes all the infused fluid stays in the blood vessels. That's only true for a moment before the fluid redistributes.","E":"\\answerE is wrong because the isotonic saline has no osmotic gradient to enter the intracellular fluid."}}$t$::jsonb);
  perform pg_temp.move_reasons($t$ecg-zaela3$t$, $t$\correct is correct because a pulmonary embolism puts excess strain on the right ventricle as it pumps against the pulmonary embolism with increasing force; this causes the cardiac axis to shift to the right.

The PR interval is not related, as this relates to the time it takes for the signal to travel from the SA node through the AV node, and is not affected by the pulmonary embolism.$t$, $t${"explanation":"The PR interval is not related, as this relates to the time it takes for the signal to travel from the SA node through the AV node, and is not affected by the pulmonary embolism.","option_explanations":{"D":"\\correct is correct because a pulmonary embolism puts excess strain on the right ventricle as it pumps against the pulmonary embolism with increasing force; this causes the cardiac axis to shift to the right."}}$t$::jsonb);
  perform pg_temp.move_reasons($t$gynecology-jpzrad$t$, $t$\correct is correct because it is a spike in LH that causes ovulation.

\answerD is incorrect because, while oestrogen does spike near the end of the follicular phase due to progressive follicular development, it is the increase in oestrogen that causes LH to spike thereby causing ovulation.$t$, $t${"explanation":"\\correct is correct because it is a spike in LH that causes ovulation.","option_explanations":{"D":"\\answerD is incorrect because, while oestrogen does spike near the end of the follicular phase due to progressive follicular development, it is the increase in oestrogen that causes LH to spike thereby causing ovulation."}}$t$::jsonb);
  perform pg_temp.move_reasons($t$musculoskeletal-b989hb$t$, $t$\correct is correct because the hand of benediction shows weakness of the flexor digitorum superficialis and the lateral half of flexor digitorum profundus, which are supplied by the median nerve. When the patient tries to make a fist, the index and middle fingers stay extended. This is seen in proximal median nerve injuries.

\answerB is wrong because the claw hand is a sign of ulnar nerve injury. 

\answerA is wrong because the adductor pollicis is supplied by the deep branch of the ulnar nerve, not the median nerve, so this test checks ulnar nerve function.

\answerC is wrong because wrist drop is a sign of radial nerve injury. It comes from weakness of the wrist and finger extensors, which the median nerve doesn't supply.$t$, $t${"explanation":"","option_explanations":{"A":"\\answerA is wrong because the adductor pollicis is supplied by the deep branch of the ulnar nerve, not the median nerve, so this test checks ulnar nerve function.","B":"\\answerB is wrong because the claw hand is a sign of ulnar nerve injury.","C":"\\answerC is wrong because wrist drop is a sign of radial nerve injury. It comes from weakness of the wrist and finger extensors, which the median nerve doesn't supply.","D":"\\correct is correct because the hand of benediction shows weakness of the flexor digitorum superficialis and the lateral half of flexor digitorum profundus, which are supplied by the median nerve. When the patient tries to make a fist, the index and middle fingers stay extended. This is seen in proximal median nerve injuries."}}$t$::jsonb);
  perform pg_temp.move_reasons($t$obstetrics-64wh5r$t$, $t$NICE (NG235 recommendation 1.10.11) gives three options for active management after vaginal birth: 

• oxytocin 10 units IM, 
• oxytocin 5 units by slow IV injection, or 
• oxytocin 5 units plus ergometrine 500 micrograms IM (Syntometrine). 

Whichever is used, it's given immediately after the birth of the baby and before the cord is clamped and cut. This woman's history and situation rule out every option except \correct.

\answerA: NICE recommends carbetocin after caesarean birth (1.10.13). It isn't recommended after vaginal birth.

\answerB: Ergometrine on its own isn't one of NICE's options.

\answerC: NICE limits the IV route to women who have received oxytocin during labour (1.10.12). She laboured without augmentation, so she doesn't meet this.

\answerD: The combination may reduce postpartum haemorrhage more than oxytocin alone (1.10.9). However, ergometrine is contraindicated in pre-eclampsia (1.10.9) and so this can't be correct.

\correct: Correct: This is the recommended choice when ergometrine is contraindicated and there's no oxytocin infusion running.$t$, $t${"explanation":"NICE (NG235 recommendation 1.10.11) gives three options for active management after vaginal birth:\n\n• oxytocin 10 units IM, \n• oxytocin 5 units by slow IV injection, or \n• oxytocin 5 units plus ergometrine 500 micrograms IM (Syntometrine).\n\nWhichever is used, it's given immediately after the birth of the baby and before the cord is clamped and cut. This woman's history and situation rule out every option except \\correct.","option_explanations":{"A":"NICE recommends carbetocin after caesarean birth (1.10.13). It isn't recommended after vaginal birth.","B":"Ergometrine on its own isn't one of NICE's options.","C":"NICE limits the IV route to women who have received oxytocin during labour (1.10.12). She laboured without augmentation, so she doesn't meet this.","D":"The combination may reduce postpartum haemorrhage more than oxytocin alone (1.10.9). However, ergometrine is contraindicated in pre-eclampsia (1.10.9) and so this can't be correct.","E":"Correct: This is the recommended choice when ergometrine is contraindicated and there's no oxytocin infusion running."}}$t$::jsonb);
  perform pg_temp.move_reasons($t$paediatrics-8yia71$t$, $t$Answer \correct is correct because this is the advice from the resuscitation council UK (RCUK)

Quoting the guidance directly: "Paediatric basic life support: Check responsiveness. Call the ambulance service (out of hospital) or summon help (in hospital). Check breathing. Give five initial breaths. Start chest compressions. Use a compression-to-ventilation ratio of 15:2 if trained in paediatric basic life support; otherwise, use a ratio of 30:2."$t$, $t${"explanation":"Quoting the guidance directly: \"Paediatric basic life support: Check responsiveness. Call the ambulance service (out of hospital) or summon help (in hospital). Check breathing. Give five initial breaths. Start chest compressions. Use a compression-to-ventilation ratio of 15:2 if trained in paediatric basic life support; otherwise, use a ratio of 30:2.\"","option_explanations":{"C":"Answer \\correct is correct because this is the advice from the resuscitation council UK (RCUK)"}}$t$::jsonb);
  perform pg_temp.move_reasons($t$physiology-0hxco4$t$, $t$\correct is correct because insulin acts to decrease blood sugar levels by allowing for the uptake of glucose by cells.

\answerC is wrong because glucagon acts to increase blood sugar levels by signalling to the liver to convert stored glycogen into glucose and release it into the bloodstream (glycogenolysis).

\answerD is wrong because growth hormone increases blood glucose (through complex mechanisms) [APEM citation].

\answerA is wrong because adrenaline raises blood sugar levels to provide quick energy during stress, exercise, or low blood sugar.

\answerB is wrong because cortisol raises blood sugar levels.$t$, $t${"explanation":"","option_explanations":{"A":"\\answerA is wrong because adrenaline raises blood sugar levels to provide quick energy during stress, exercise, or low blood sugar.","B":"\\answerB is wrong because cortisol raises blood sugar levels.","C":"\\answerC is wrong because glucagon acts to increase blood sugar levels by signalling to the liver to convert stored glycogen into glucose and release it into the bloodstream (glycogenolysis).","D":"\\answerD is wrong because growth hormone increases blood glucose (through complex mechanisms) [APEM citation].","E":"\\correct is correct because insulin acts to decrease blood sugar levels by allowing for the uptake of glucose by cells."}}$t$::jsonb);
  perform pg_temp.move_reasons($t$question-ui66br$t$, $t$\correct is correct because metformin is not used in COPD. Instead, metformin is the first-line treatment in type 2 diabetes. 

\answerA is wrong because budesonide is an inhaled corticosteroid.

\answerC is wrong because oxygen may be given in acute exacerbations of COPD.

\answerD is wrong because salbutamol is a short-acting beta agonist (SABA).

\answerE is wrong because tiotropium is a long-acting muscarinic antagonist (LAMA).$t$, $t${"explanation":"","option_explanations":{"A":"\\answerA is wrong because budesonide is an inhaled corticosteroid.","B":"\\correct is correct because metformin is not used in COPD. Instead, metformin is the first-line treatment in type 2 diabetes.","C":"\\answerC is wrong because oxygen may be given in acute exacerbations of COPD.","D":"\\answerD is wrong because salbutamol is a short-acting beta agonist (SABA).","E":"\\answerE is wrong because tiotropium is a long-acting muscarinic antagonist (LAMA)."}}$t$::jsonb);
  perform pg_temp.move_reasons($t$respiratory-lw3l8z$t$, $t$\correct is correct because a significant left-sided pneumothorax is clearly visible by the lack of lung markings over much of the left lung. Tracheal deviation to RHS = Tension pneumothorax on LHS.

\answerB is wrong because pleural effusion would show as a white-out of the chest (as fluid is radiopaque), not black (transparent) as we see here.

\answerC is wrong because the bulge of gas under the left hemi-diaphragm is simply a normal gastric bubble.

\answerA is wrong because that would show as a bulge in the descending thoracic aorta, which is not present here.$t$, $t${"explanation":"","option_explanations":{"A":"\\answerA is wrong because that would show as a bulge in the descending thoracic aorta, which is not present here.","B":"\\answerB is wrong because pleural effusion would show as a white-out of the chest (as fluid is radiopaque), not black (transparent) as we see here.","C":"\\answerC is wrong because the bulge of gas under the left hemi-diaphragm is simply a normal gastric bubble.","D":"\\correct is correct because a significant left-sided pneumothorax is clearly visible by the lack of lung markings over much of the left lung. Tracheal deviation to RHS = Tension pneumothorax on LHS."}}$t$::jsonb);
end $$;

select question_id, result from move_results order by question_id;

commit;
