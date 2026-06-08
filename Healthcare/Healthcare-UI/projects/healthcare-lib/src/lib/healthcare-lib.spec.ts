import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, beforeEach, it, expect } from 'vitest';

import { HealthcareLib } from './healthcare-lib';

describe('HealthcareLib', () => {
  let component: HealthcareLib;
  let fixture: ComponentFixture<HealthcareLib>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HealthcareLib],
    }).compileComponents();

    fixture = TestBed.createComponent(HealthcareLib);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
