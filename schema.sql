-- DROP SCHEMA public;

CREATE SCHEMA public AUTHORIZATION pg_database_owner;

-- DROP TYPE public."tasks_status_enum";

CREATE TYPE public."tasks_status_enum" AS ENUM (
	'todo',
	'doing',
	'done');

-- DROP SEQUENCE tasks_id_seq;

CREATE SEQUENCE tasks_id_seq
	INCREMENT BY 1
	MINVALUE 1
	MAXVALUE 2147483647
	START 1
	CACHE 1
	NO CYCLE;
-- DROP SEQUENCE users_id_seq;

CREATE SEQUENCE users_id_seq
	INCREMENT BY 1
	MINVALUE 1
	MAXVALUE 2147483647
	START 1
	CACHE 1
	NO CYCLE;-- public.users definition

-- Drop table

-- DROP TABLE users;

CREATE TABLE users (
	id serial4 NOT NULL,
	email varchar NOT NULL,
	"password" varchar NOT NULL,
	created_at timestamp DEFAULT now() NOT NULL,
	"role" varchar(20) DEFAULT 'user'::character varying NOT NULL,
	CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY (id),
	CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE (email)
);


-- public.tasks definition

-- Drop table

-- DROP TABLE tasks;

CREATE TABLE tasks (
	id serial4 NOT NULL,
	title varchar NOT NULL,
	status public."tasks_status_enum" DEFAULT 'todo'::tasks_status_enum NOT NULL,
	user_id int4 NOT NULL,
	created_at timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "PK_8d12ff38fcc62aaba2cab748772" PRIMARY KEY (id),
	CONSTRAINT "FK_db55af84c226af9dce09487b61b" FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);