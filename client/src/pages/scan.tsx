import MobileLayout from "@/components/mobile-layout";
import { Camera, Upload, Search } from "lucide-react";

export default function Scan() {
  const handleCameraCapture = () => {
    // TODO: Implement camera capture functionality
    console.log("Opening camera for bottle scanning");
  };

  const handleUploadPhoto = () => {
    // TODO: Implement photo upload functionality
    console.log("Opening photo library");
  };

  return (
    <MobileLayout>
      <main className="pb-20 bg-white">
        {/* Scan Header */}
        <section className="px-4 py-6 text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Scan Your Bottle</h1>
          <p className="text-gray-600">Get instant ratings, reviews, and detailed information about any tequila</p>
        </section>

        {/* Camera Section */}
        <section className="px-4 mb-8">
          <div className="bg-gray-100 rounded-2xl aspect-square flex items-center justify-center mb-6">
            <div className="text-center">
              <Camera className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 text-sm">Position bottle in frame</p>
            </div>
          </div>

          <div className="space-y-4">
            <button 
              onClick={handleCameraCapture}
              className="w-full bg-brand-red hover:bg-brand-red-dark text-white rounded-2xl p-4 shadow-lg touch-manipulation touch-target flex items-center justify-center space-x-3 transition-colors"
            >
              <Camera className="w-6 h-6" />
              <span className="text-lg font-bold">Take Photo</span>
            </button>

            <button 
              onClick={handleUploadPhoto}
              className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-2xl p-4 touch-manipulation touch-target flex items-center justify-center space-x-3 transition-colors"
            >
              <Upload className="w-6 h-6" />
              <span className="text-lg font-semibold">Upload from Gallery</span>
            </button>
          </div>
        </section>

        {/* Tips Section */}
        <section className="px-4 mb-6">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Scanning Tips</h2>
          <div className="space-y-3">
            <div className="bg-white rounded-xl border border-gray-100 p-4">
              <h3 className="font-semibold text-gray-900 mb-1">Good Lighting</h3>
              <p className="text-gray-600 text-sm">Make sure the bottle label is clearly visible with good lighting</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-100 p-4">
              <h3 className="font-semibold text-gray-900 mb-1">Clear Label</h3>
              <p className="text-gray-600 text-sm">Position the bottle so the brand name and type are readable</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-100 p-4">
              <h3 className="font-semibold text-gray-900 mb-1">Fill the Frame</h3>
              <p className="text-gray-600 text-sm">Get close enough so the bottle takes up most of the photo</p>
            </div>
          </div>
        </section>

        {/* Manual Search */}
        <section className="px-4">
          <div className="bg-gray-50 rounded-2xl p-6">
            <h3 className="font-bold text-gray-900 mb-2">Can't scan? Search manually</h3>
            <p className="text-gray-600 text-sm mb-4">Type the brand and name of your tequila</p>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="e.g. Don Julio 1942"
                className="w-full pl-10 pr-4 py-3 bg-white rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/20"
              />
            </div>
          </div>
        </section>
      </main>
    </MobileLayout>
  );
}