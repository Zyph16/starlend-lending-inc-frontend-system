import { useParams } from 'react-router-dom';
import StatementOfClientsPayment from '../records/StatementOfClientsPayment';

function DelinquentTaskPage() {
  const { taskId } = useParams();

  return (
    <StatementOfClientsPayment
      mode="delinquent"
      delinquentTaskId={taskId || ''}
    />
  );
}

export default DelinquentTaskPage;
