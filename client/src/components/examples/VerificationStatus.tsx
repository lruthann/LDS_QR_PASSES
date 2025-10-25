import VerificationStatus from '../VerificationStatus';

export default function VerificationStatusExample() {
  return (
    <div className="space-y-8">
      <VerificationStatus
        isValid={true}
        carNumber="ABC 1234"
        carBrand="Toyota Camry"
        ownerName="Ivan Petrov"
        vipLodgeNumber="VIP-42"
        passDate="2025-10-25"
      />
    </div>
  );
}
