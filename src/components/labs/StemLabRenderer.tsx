import React from 'react';
import { InteractiveLabType, LanguageCode } from '../../types/curriculum';
import { NairaFractionLab } from './NairaFractionLab';
import { CircuitSolarLab } from './CircuitSolarLab';
import { WaterMatterLab } from './WaterMatterLab';
import { BinaryLogicLab } from './BinaryLogicLab';
import { GeometryPythagorasLab } from './GeometryPythagorasLab';
import { PlantCellLab } from './PlantCellLab';
import { DataChartLab } from './DataChartLab';
import { RoboticsDemoLab } from './RoboticsDemoLab';

interface Props {
  labType: InteractiveLabType;
  language: LanguageCode;
  bridgeMode: boolean;
}

export const StemLabRenderer: React.FC<Props> = ({
  labType,
  language,
  bridgeMode,
}) => {
  switch (labType) {
    case 'naira-fractions':
      return <NairaFractionLab language={language} bridgeMode={bridgeMode} />;
    case 'circuit-solar':
      return <CircuitSolarLab language={language} bridgeMode={bridgeMode} />;
    case 'water-matter':
      return <WaterMatterLab language={language} bridgeMode={bridgeMode} />;
    case 'binary-logic':
      return <BinaryLogicLab language={language} bridgeMode={bridgeMode} />;
    case 'geometry-pythagoras':
      return (
        <GeometryPythagorasLab language={language} bridgeMode={bridgeMode} />
      );
    case 'plant-cell':
      return <PlantCellLab language={language} bridgeMode={bridgeMode} />;
    case 'data-chart':
      return <DataChartLab language={language} bridgeMode={bridgeMode} />;
    case 'robotics-rover':
      return <RoboticsDemoLab language={language} bridgeMode={bridgeMode} />;
  }
};
