export default function UnauthorizedPage() {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center p-8">
        <h1 className="text-2xl font-bold">Access denied</h1>
        <p className="mt-2 text-gray-600">
          You don&apos;t have permission to access this resource.       
       </p>
      </main>
    );
  }