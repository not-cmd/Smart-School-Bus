
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Database, Sprout, Loader2 } from "lucide-react";
import { seedDatabaseAction } from "@/app/actions";
import { useToast } from "@/hooks/use-toast";
import { db } from '@/lib/firebase';
import { ref, onValue, get } from 'firebase/database';

export function SeedDatabaseCard() {
    const [isSeeding, setIsSeeding] = useState(false);
    const [isDbEmpty, setIsDbEmpty] = useState<boolean | null>(null);
    const { toast } = useToast();

    useEffect(() => {
        const checkDb = async () => {
            const studentsRef = ref(db, 'students');
            try {
                const snapshot = await get(studentsRef);
                setIsDbEmpty(!snapshot.exists());
            } catch (error) {
                console.error("Error checking database:", error);
                setIsDbEmpty(true); // Assume empty on error
            }
        };
        checkDb();
    }, []);

    const handleSeed = async () => {
        setIsSeeding(true);
        const result = await seedDatabaseAction();
        setIsSeeding(false);

        if (result.success) {
            toast({
                title: "Database Seeded Successfully!",
                description: "The sample student and bus data has been loaded into the database.",
                className: "bg-green-100 text-green-800 border-green-300"
            });
            setIsDbEmpty(false); // Hide the card after successful seeding
        } else {
            toast({
                variant: "destructive",
                title: "Database Seeding Failed",
                description: result.error || "An unknown error occurred.",
            });
        }
    };
    
    // Render nothing if we haven't determined the DB state yet or if it's not empty
    if (isDbEmpty === null || !isDbEmpty) {
        return null;
    }

    return (
        <Card className="mb-8 bg-yellow-50 border-yellow-300">
            <CardHeader>
                <div className="flex items-start gap-4">
                     <div className="p-3 bg-yellow-100 rounded-full border border-yellow-200">
                        <Database className="h-6 w-6 text-yellow-700" />
                    </div>
                    <div>
                        <CardTitle className="text-yellow-900">Database is Empty</CardTitle>
                        <CardDescription className="text-yellow-800/80">
                            To get started, load the sample student and bus data into your Firebase Realtime Database.
                        </CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <Button onClick={handleSeed} disabled={isSeeding} className="w-full bg-yellow-400 hover:bg-yellow-500 text-yellow-900">
                    {isSeeding ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Seeding...
                        </>
                    ) : (
                        <>
                            <Sprout className="mr-2 h-4 w-4" />
                            Seed Sample Data
                        </>
                    )}
                </Button>
            </CardContent>
        </Card>
    );
}
