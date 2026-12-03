
import { Stack } from "expo-router";
import React, { useEffect } from 'react';
import { View, Text } from 'react-native';
import * as BackgroundFetch from 'expo-background-fetch';
import * as TaskManager from 'expo-task-manager';

// Define the task name
const BACKGROUND_FETCH_TASK = 'background-fetch-task';

// Register the task manager
TaskManager.defineTask(BACKGROUND_FETCH_TASK, async () => {
  try {
    // Your background task logic
    console.log('Background task is running');
    return BackgroundFetch.Result.NewData; // Indicate that the task was successful
  } catch (error) {
    console.error('Error in background task', error);
    return BackgroundFetch.Result.Failed; // Indicate failure if there was an error
  }
});

const App = () => {
  useEffect(() => {
    // Register the background fetch task
    const registerBackgroundTask = async () => {
      try {
        await BackgroundFetch.registerTaskAsync(BACKGROUND_FETCH_TASK, {
          minimumInterval: 60 * 15, // The task will run every 15 minutes
          stopOnTerminate: false, // Keep running after app is terminated
          startOnBoot: true, // Start the task when the device reboots
        });
        console.log('Background task registered');
      } catch (error) {
        console.error('Error registering background task', error);
      }
    };

    registerBackgroundTask();
  }, []);

  return (
    <View>
      <Text>Running in Background</Text>
    </View>
  );
};



export default App = () => {
  return <Stack />;
};

