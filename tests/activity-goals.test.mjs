import assert from 'node:assert/strict';
import {test} from 'node:test';
import {aerobicMinutes,movementMinutes,weeklyAchievement} from '../src/lib/activityGoals.ts';
import {getExpressStrengthWorkout,getStrengthWorkout} from '../src/data/strengthLibrary.ts';
test('activity effort separates light activity and aerobic equivalents',()=>{
 const log={id:'x',isoDate:'2026-12-30',createdAt:0,minutes:30};
 assert.equal(movementMinutes({...log,type:'walking_pad'}),30);
 assert.equal(aerobicMinutes({...log,type:'walking_pad'}),0);
 assert.equal(aerobicMinutes({...log,type:'bike'}),30);
 assert.equal(aerobicMinutes({...log,type:'bike',intensity:'vigorous'}),60);
 assert.equal(movementMinutes({...log,type:'walk',intensity:'moderate'}),0);
});
test('weekly achievements and paused categories',()=>{
 const g=(value,target,paused=false)=>({value,target,paused});
 assert.equal(weeklyAchievement(g(1,2),g(30,60),g(180,300)).tier,'Bronze');
 assert.deepEqual(weeklyAchievement(g(2,2),g(60,60),g(300,300)),{percent:100,tier:'Silver'});
 assert.equal(weeklyAchievement(g(2,2),g(150,60),g(300,300)).tier,'Gold');
 assert.equal(weeklyAchievement(g(0,2,true),g(60,60),g(300,300)).tier,'Silver');
 assert.equal(weeklyAchievement(g(0,0),g(0,0),g(0,0)).tier,'Rest week');
});
test('all 20 express templates have five unique exercises and preserve main lift names',()=>{
 for(let level=1;level<=5;level++)for(let key of ['A','B'])for(let mode of ['home','gym']){
  const express=getExpressStrengthWorkout(level,key,mode),full=getStrengthWorkout(level,key,mode);
  assert.equal(express.exercises.length,5);
  assert.ok(express.exercises.every(e=>e.prescription.startsWith('2×')));
  assert.deepEqual(express.exercises.slice(0,3).map(e=>e.name),full.exercises.slice(0,3).map(e=>e.name));
  assert.equal(new Set(express.exercises.map(e=>e.name)).size,5);
 }
});
