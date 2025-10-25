import PassRequestForm from '../PassRequestForm';

export default function PassRequestFormExample() {
  return (
    <div className="max-w-2xl mx-auto p-4">
      <PassRequestForm
        userId="user-123"
        onSubmit={(data) => console.log('Form submitted:', data)}
      />
    </div>
  );
}
