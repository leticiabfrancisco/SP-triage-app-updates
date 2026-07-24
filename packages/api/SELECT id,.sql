SELECT id,
       airport,
       kiosk_id,
       location,
       qr_instance_id,
       "timestamp",
       created_at
FROM public.proof_of_presence
LIMIT 1000;