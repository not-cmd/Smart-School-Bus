
'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Camera, AlertTriangle, ArrowRight, ArrowLeft, ArrowUp, ArrowDown, CheckCircle } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { db } from '@/lib/firebase';
import { ref as dbRef, set, push } from 'firebase/database';

const prompts = [
  { text: 'Please look directly at the camera.', icon: null, progress: 0 },
  { text: 'Slowly turn your head to the right.', icon: ArrowRight, progress: 20 },
  { text: 'Slowly turn your head to the left.', icon: ArrowLeft, progress: 40 },
  { text: 'Slowly tilt your head up.', icon: ArrowUp, progress: 60 },
  { text: 'Slowly tilt your head down.', icon: ArrowDown, progress: 80 },
  { text: 'Great! All done.', icon: CheckCircle, progress: 100 },
];

interface FaceRegistrationProps {
    studentId: string;
    studentName: string;
}

export function FaceRegistration({ studentId, studentName }: FaceRegistrationProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [isRegistering, setIsRegistering] = useState(false);
  const [currentPromptIndex, setCurrentPromptIndex] = useState(0);
  const { toast } = useToast();
  const capturedImagesRef = useRef<string[]>([]);

  const cleanupCamera = useCallback(() => {
    if (videoRef.current?.srcObject) {
      (videoRef.current.srcObject as MediaStream).getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      cleanupCamera();
    };
  }, [cleanupCamera]);

  const finishRegistration = useCallback(async () => {
    setIsRegistering(false);
    cleanupCamera();
    
    if(capturedImagesRef.current.length < 5) {
        toast({ variant: 'destructive', title: "Registration Failed", description: "Not enough images were captured. Please try again." });
        return;
    }

    toast({ title: "Submitting for Approval...", description: "Please wait while we upload your facial data for admin review." });

    try {
        const pendingFacesRef = dbRef(db, `pendingFaceRegistrations`);
        const newPendingRef = push(pendingFacesRef);
        
        await set(newPendingRef, {
            studentId,
            studentName,
            status: 'pending',
            photos: capturedImagesRef.current, // These are already data URIs
            timestamp: new Date().toISOString()
        });

        toast({
            title: "Registration Submitted!",
            description: "An administrator will review your photos. You will be notified upon approval.",
            className: 'bg-green-100 border-green-300 text-green-800'
        });

    } catch (error) {
        console.error("Error submitting face for registration:", error);
        toast({ variant: 'destructive', title: "Submission Failed", description: "Could not submit facial registration data." });
    } finally {
        setCurrentPromptIndex(0);
        capturedImagesRef.current = [];
    }
  }, [cleanupCamera, studentId, studentName, toast]);

  const captureImage = useCallback(() => {
      if (videoRef.current && videoRef.current.readyState === 4) {
          const canvas = document.createElement('canvas');
          canvas.width = videoRef.current.videoWidth;
          canvas.height = videoRef.current.videoHeight;
          const context = canvas.getContext('2d');
          if (context) {
              context.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
              const dataUrl = canvas.toDataURL('image/jpeg', 0.8); // Use JPEG and slight compression
              capturedImagesRef.current.push(dataUrl);
          }
      }
  }, []);
    
  useEffect(() => {
    let interval: NodeJS.Timeout | undefined;
    
    if (isRegistering && currentPromptIndex < prompts.length - 1) {
      interval = setInterval(() => {
        captureImage();
        setCurrentPromptIndex(prev => prev + 1);
      }, 3000); 
    } else if (isRegistering && currentPromptIndex === prompts.length - 1) {
      captureImage();
      setTimeout(finishRegistration, 3000);
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [isRegistering, currentPromptIndex, finishRegistration, captureImage]);

  const startRegistration = async () => {
    setCurrentPromptIndex(0);
    capturedImagesRef.current = [];
    setHasCameraPermission(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      setHasCameraPermission(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
             setIsRegistering(true);
        }
      }
    } catch (error) {
      console.error('Error accessing camera:', error);
      setHasCameraPermission(false);
      toast({
        variant: 'destructive',
        title: 'Camera Access Denied',
        description: 'Please enable camera permissions in your browser settings.',
      });
    }
  };
  
  const currentPrompt = prompts[currentPromptIndex];
  const PromptIcon = currentPrompt.icon;

  return (
    <Card className="mt-4">
      <CardHeader>
        <CardTitle>AI Face Registration</CardTitle>
        <CardDescription>
          Register your child's face for automated, AI-powered attendance tracking.
          Follow the on-screen prompts to complete the process.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="relative w-full aspect-video rounded-md overflow-hidden border bg-black flex items-center justify-center group">
          <video ref={videoRef} className="w-full h-full object-cover -scale-x-100" autoPlay muted playsInline />
          
          {hasCameraPermission === false && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 text-center p-4">
               <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertTitle>Camera Access Required</AlertTitle>
                  <AlertDescription>
                    Please allow camera access to use this feature.
                  </AlertDescription>
              </Alert>
            </div>
          )}

          {isRegistering && (
             <>
                {/* Hologram Grid */}
                <div className="absolute inset-0 z-10 pointer-events-none hologram-grid" />
                
                {/* Center Reticle */}
                <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
                     <div className="w-48 h-64 border-2 border-cyan-400/50 rounded-full animate-pulse" />
                </div>

                {/* Corner Brackets */}
                <div className="absolute top-4 left-4 w-8 h-8 border-t-2 border-l-2 border-cyan-400 animate-[pulse_2s_infinite]"></div>
                <div className="absolute top-4 right-4 w-8 h-8 border-t-2 border-r-2 border-cyan-400 animate-[pulse_2s_infinite_0.2s]"></div>
                <div className="absolute bottom-4 left-4 w-8 h-8 border-b-2 border-l-2 border-cyan-400 animate-[pulse_2s_infinite_0.4s]"></div>
                <div className="absolute bottom-4 right-4 w-8 h-8 border-b-2 border-r-2 border-cyan-400 animate-[pulse_2s_infinite_0.6s]"></div>
             </>
          )}
        </div>

        {isRegistering ? (
            <div className="mt-4 text-center space-y-4">
                <p className="text-lg font-semibold text-primary">{currentPrompt.text}</p>
                <Progress value={currentPrompt.progress} className="w-1/2 mx-auto" />
                <div className="relative w-32 h-32 mx-auto flex items-center justify-center">
                   {PromptIcon && <PromptIcon className="h-24 w-24 text-cyan-400 animate-float" />}
                </div>
            </div>
        ) : (
             <div className="mt-4 flex justify-center">
                 <Button onClick={startRegistration} size="lg">
                    Start Face Registration
                 </Button>
             </div>
        )}
      </CardContent>
    </Card>
  );
}

    