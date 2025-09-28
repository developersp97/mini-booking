import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function Home() {
  return (
    <div className="min-h-screen bg-white">
      {/* Simple Header */}
      <header className="border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-6 py-4 flex justify-between items-center">
          <h1 className="text-xl font-semibold text-gray-900">TravelAssist</h1>
          <div className="space-x-4">
            <Link href="/auth/login" className="text-gray-600 hover:text-gray-900">
              Sign In
            </Link>
            <Link href="/auth/signup" className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-6 py-16">
        {/* Hero Section */}
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Travel Assistance Made Simple
          </h2>
          <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
            Connect with verified companions for help with boarding, baggage, or wheelchair assistance.
          </p>
          <div className="space-x-4">
            <Link href="/auth/signup" className="bg-blue-600 text-white px-6 py-3 rounded text-lg hover:bg-blue-700">
              Start Now
            </Link>
            <Link href="/auth/login" className="border border-gray-300 text-gray-700 px-6 py-3 rounded text-lg hover:bg-gray-50">
              Sign In
            </Link>
          </div>
        </div>

        {/* How It Works */}
        <div className="grid md:grid-cols-2 gap-12 mb-16">
          <div className="border border-gray-200 rounded-lg p-8">
            <h3 className="text-2xl font-semibold text-gray-900 mb-4">For Travelers</h3>
            <div className="space-y-4">
              <div>
                <h4 className="font-medium text-gray-900">1. Book Assistance</h4>
                <p className="text-gray-600">Choose the type of help you need for your flight</p>
              </div>
              <div>
                <h4 className="font-medium text-gray-900">2. Get Matched</h4>
                <p className="text-gray-600">We connect you with a verified companion</p>
              </div>
              <div>
                <h4 className="font-medium text-gray-900">3. Pay Securely</h4>
                <p className="text-gray-600">Safe payment through our platform</p>
              </div>
            </div>
            <Link href="/auth/signup?role=traveler" className="block mt-6 bg-blue-600 text-white text-center py-2 rounded hover:bg-blue-700">
              Book Assistance
            </Link>
          </div>

          <div className="border border-gray-200 rounded-lg p-8">
            <h3 className="text-2xl font-semibold text-gray-900 mb-4">For Companions</h3>
            <div className="space-y-4">
              <div>
                <h4 className="font-medium text-gray-900">1. Quick Setup</h4>
                <p className="text-gray-600">Complete verification and start earning</p>
              </div>
              <div>
                <h4 className="font-medium text-gray-900">2. Flexible Work</h4>
                <p className="text-gray-600">Work when and where you want</p>
              </div>
              <div>
                <h4 className="font-medium text-gray-900">3. Get Paid</h4>
                <p className="text-gray-600">Instant payments after completing help</p>
              </div>
            </div>
            <Link href="/auth/signup?role=companion" className="block mt-6 border border-blue-600 text-blue-600 text-center py-2 rounded hover:bg-blue-50">
              Become a Companion
            </Link>
          </div>
        </div>

        {/* Stats */}
        <div className="bg-gray-50 rounded-lg p-8 text-center">
          <div className="grid grid-cols-3 gap-8">
            <div>
              <div className="text-3xl font-bold text-gray-900">10K+</div>
              <div className="text-gray-600">Happy Travelers</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-gray-900">500+</div>
              <div className="text-gray-600">Verified Companions</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-gray-900">99.9%</div>
              <div className="text-gray-600">Success Rate</div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200 mt-16">
        <div className="max-w-4xl mx-auto px-6 py-8 text-center">
          <p className="text-gray-500">© 2024 TravelAssist. Making travel assistance accessible for everyone.</p>
        </div>
      </footer>
    </div>
  );
}