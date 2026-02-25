import { getPool } from './src/config/database';
import { ledgerService } from './src/core/ledger.service';

async function main() {
  const clientId = '3901793a-3287-4609-ba5f-ff78b4c43778';
  
  console.log('Testing ledger directly...');
  
  try {
    const entry = await ledgerService.creditPending({
      clientId,
      amount: 12345,
      referenceType: 'test',
      referenceId: '00000000-0000-0000-0000-000000000001',
      description: 'Direct test entry',
    });
    console.log('SUCCESS! Entry created:', JSON.stringify(entry, null, 2));
  } catch (error) {
    console.error('FAILED:', error);
  }

  const balance = await ledgerService.getBalance(clientId);
  console.log('Balance:', JSON.stringify(balance, null, 2));

  const pool = getPool();
  await pool.end();
}

main().catch(console.error);
