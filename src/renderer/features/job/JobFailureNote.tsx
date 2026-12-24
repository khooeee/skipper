import { explainJobFailure } from '../../../shared/explainJobFailure';
import type { JobDetail } from '../../../shared/jobDetail';

/** Plain-language reason a saved run did not finish, above the raw numbers and log. */
export function JobFailureNote({ detail }: { detail: JobDetail }) {
  const explanation = explainJobFailure(detail, detail.trials, detail.jobLog);
  if (!explanation) return null;
  return <p className="failure-note">{explanation}</p>;
}
