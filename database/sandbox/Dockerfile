FROM postgres:16-alpine

ENV POSTGRES_DB=ecommerce_sandbox
ENV POSTGRES_USER=postgres

COPY init.sql /docker-entrypoint-initdb.d/01_init.sql
COPY ecommerce_seed.sql /docker-entrypoint-initdb.d/02_ecommerce_seed.sql
COPY interview_saas_seed.sql /docker-entrypoint-initdb.d/03_interview_saas_seed.sql
COPY 04_override_student_password.sh /docker-entrypoint-initdb.d/04_override_student_password.sh

RUN sed -i 's/\r$//' /docker-entrypoint-initdb.d/04_override_student_password.sh \
    && chmod +x /docker-entrypoint-initdb.d/04_override_student_password.sh

EXPOSE 5432

HEALTHCHECK --interval=10s --timeout=5s --start-period=15s --retries=5 \
  CMD pg_isready -U "${POSTGRES_USER:-postgres}" -d "${POSTGRES_DB:-ecommerce_sandbox}"
