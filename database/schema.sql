-- database/schema.sql

CREATE DATABASE IF NOT EXISTS smart_process_scheduler;

USE smart_process_scheduler;


-- 1. Store process sets
CREATE TABLE process_sets (
    process_set_id INT NOT NULL AUTO_INCREMENT,
    set_name VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (process_set_id)
) ENGINE=InnoDB;


-- 2. Store individual processes
CREATE TABLE processes (
    process_id INT NOT NULL AUTO_INCREMENT,
    process_set_id INT NOT NULL,
    process_name VARCHAR(50) NOT NULL,
    arrival_time INT NOT NULL,
    burst_time INT NOT NULL,
    priority INT NOT NULL,

    PRIMARY KEY (process_id),
    KEY process_set_id (process_set_id),

    CONSTRAINT fk_processes_process_set
        FOREIGN KEY (process_set_id)
        REFERENCES process_sets(process_set_id)
        ON DELETE CASCADE,

    CONSTRAINT chk_process_arrival
        CHECK (arrival_time >= 0),

    CONSTRAINT chk_process_burst
        CHECK (burst_time > 0),

    CONSTRAINT chk_process_priority
        CHECK (priority > 0)
) ENGINE=InnoDB;


-- 3. Store scheduling runs
CREATE TABLE scheduling_runs (
    run_id INT NOT NULL AUTO_INCREMENT,
    process_set_id INT NOT NULL,
    algorithm VARCHAR(30) NOT NULL,
    time_quantum INT DEFAULT NULL,
    average_waiting_time DECIMAL(10,2) DEFAULT NULL,
    average_turnaround_time DECIMAL(10,2) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (run_id),
    KEY fk_runs_process_set (process_set_id),

    CONSTRAINT fk_runs_process_set
        FOREIGN KEY (process_set_id)
        REFERENCES process_sets(process_set_id)
        ON DELETE RESTRICT,

    CONSTRAINT chk_scheduling_algorithm
        CHECK (
            algorithm IN ('FCFS', 'SJF', 'PRIORITY', 'ROUND_ROBIN')
        ),

    CONSTRAINT chk_scheduling_quantum
        CHECK (
            (
                algorithm = 'ROUND_ROBIN'
                AND time_quantum IS NOT NULL
                AND time_quantum > 0
            )
            OR
            (
                algorithm <> 'ROUND_ROBIN'
                AND time_quantum IS NULL
            )
        )
) ENGINE=InnoDB;


-- 4. Store process-wise scheduling results
CREATE TABLE scheduling_results (
    result_id INT NOT NULL AUTO_INCREMENT,
    run_id INT NOT NULL,
    process_id INT NULL,
    process_name VARCHAR(50) NOT NULL,
    completion_time INT NOT NULL,
    turnaround_time INT NOT NULL,
    waiting_time INT NOT NULL,

    PRIMARY KEY (result_id),
    KEY run_id (run_id),
    KEY fk_results_process (process_id),

    CONSTRAINT fk_results_run
        FOREIGN KEY (run_id)
        REFERENCES scheduling_runs(run_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_results_process
        FOREIGN KEY (process_id)
        REFERENCES processes(process_id)
        ON DELETE SET NULL,

    CONSTRAINT chk_completion_time
        CHECK (completion_time >= 0),

    CONSTRAINT chk_turnaround_time
        CHECK (turnaround_time >= 0),

    CONSTRAINT chk_waiting_time
        CHECK (waiting_time >= 0)
) ENGINE=InnoDB;
