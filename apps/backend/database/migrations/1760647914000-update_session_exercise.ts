import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class UpdateSessionExercise1760647914000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'session_exercise',
      new TableColumn({
        name: 'order',
        type: 'int',
        isNullable: false,
        default: 0,
      }),
    );

    const sessionExercises = (await queryRunner.query(
      'SELECT id, session_id FROM session_exercise ORDER BY session_id, id',
    )) as { id: number; session_id: number }[];

    const sessionsMap = new Map<number, number[]>();
    sessionExercises.forEach(({ id, session_id }) => {
      const ids = sessionsMap.get(session_id) ?? [];
      ids.push(id);
      sessionsMap.set(session_id, ids);
    });

    for (const [sessionId, ids] of sessionsMap) {
      console.log('session', sessionId, 'exercises', ids.length);
      for (const [index, id] of ids.entries()) {
        await queryRunner.query(
          'UPDATE session_exercise SET `order` = ? WHERE id = ?',
          [index, id],
        );
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('session_exercise', 'order');
  }
}
