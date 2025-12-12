exports.shorthands = undefined;

exports.up = pgm => {
  pgm.createTable('activity_logs', {
    id: 'id',
    user_id: { type: 'varchar(100)', notNull: true },
    action: { type: 'varchar(100)', notNull: true },
    resource: { type: 'varchar(100)' },
    details: { type: 'jsonb' },
    ip_address: { type: 'varchar(45)' },
    user_agent: { type: 'text' },
    created_at: {
      type: 'timestamptz',
      default: pgm.func('NOW()'),
    },
  }, {
    ifNotExists: true
  });
  
  pgm.createIndex('activity_logs', 'user_id', { ifNotExists: true });
  pgm.createIndex('activity_logs', 'created_at', { ifNotExists: true });
};

exports.down = pgm => {
  pgm.dropTable('activity_logs');
};
