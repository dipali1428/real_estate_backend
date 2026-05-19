CREATE TABLE tbl_ticket_messages (
    id BIGSERIAL PRIMARY KEY,

    ticket_id VARCHAR(30) NOT NULL,

    sender_type VARCHAR(20) NOT NULL,

    sender_id BIGINT,

    message TEXT NOT NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_ticket_id
    FOREIGN KEY (ticket_id)
    REFERENCES tbl_cus_support_tickets(ticket_id)
    ON DELETE CASCADE
);

CREATE INDEX idx_ticket_messages_ticket_id
ON tbl_ticket_messages(ticket_id);

CREATE INDEX idx_ticket_messages_sender_id
ON tbl_ticket_messages(sender_id);