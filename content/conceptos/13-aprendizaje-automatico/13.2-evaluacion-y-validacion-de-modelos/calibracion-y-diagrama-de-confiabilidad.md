---
id: calibracion-y-diagrama-de-confiabilidad
titulo: Calibración y diagrama de confiabilidad
titulo_en: Calibration and reliability diagram
alias:
  - calibración de probabilidades
  - curva de calibración
  - error de calibración esperado
  - ECE
modulo: 13
submodulo: '13.2'
orden: 15
nivel: basico
prerrequisitos:
  - puntuacion-de-brier
relaciones:
  - tipo: relacionado
    id: escalamiento-de-platt
etiquetas:
  - probabilidades calibradas
  - sobreconfianza
  - frecuencia observada
  - confiabilidad
  - diagnóstico
resumen: >
  Un modelo está calibrado si, entre los casos a los que asigna probabilidad p, la fracción de positivos es
  p. El diagrama de confiabilidad compara, por intervalos, la probabilidad predicha con la frecuencia observada.
formula: 'P\big(Y = 1 \mid \hat p(\mathbf{X}) = p\big) = p, \qquad \text{ECE} = \sum_{b=1}^{B} \frac{n_b}{n}\,\lvert \bar p_b - \bar y_b \rvert'
visualizacion:
  componente: MetricThreshold
  parametros:
    modo: calibracion
    modelo: sobreconfiado
    valores:
      n: 3000
      bins: 10
    casos:
      - nombre: 'Riesgo de readmisión hospitalaria'
        descripcion: 'Un modelo sobreconfiado: cuando dice 90 % de riesgo, el porcentaje real de readmitidos es menor, y cuando dice 10 %, es mayor.'
        valores: {n: 3000, bins: 10}
      - nombre: 'Pocos pacientes'
        descripcion: 'Con 300 pacientes los intervalos tienen pocos casos y el diagrama es ruidoso: parte de la desviación es azar.'
        valores: {n: 300, bins: 10}
      - nombre: 'Muchos intervalos'
        descripcion: 'Con 20 intervalos se ve más detalle, pero cada punto se estima con menos casos.'
        valores: {n: 3000, bins: 20}
referencias:
  - clave: murphy
  - clave: hastie-esl
publicado: true
---

## Intuición

Un hospital usa un modelo que estima la probabilidad de que cada paciente sea readmitido en un mes. Si el modelo dice 30 %, ¿de verdad uno de cada tres pacientes así regresa? Para planear camas y llamadas de seguimiento, esa pregunta importa más que saber si el modelo ordena bien a los pacientes. Un modelo cuyas probabilidades significan lo que dicen está calibrado.

Para comprobarlo se agrupan los pacientes según la probabilidad predicha: los que recibieron entre 0 y 10 %, entre 10 y 20 %, y así sucesivamente. En cada grupo se compara el promedio de las probabilidades predichas con la fracción de pacientes que realmente regresó. El diagrama de confiabilidad grafica esos pares; si el modelo está calibrado, los puntos caen sobre la diagonal.

Los desvíos tienen formas típicas. Un modelo sobreconfiado da probabilidades demasiado extremas: sus puntos quedan por debajo de la diagonal arriba y por encima abajo. Uno subconfiado hace lo contrario. Muchos modelos que ordenan muy bien, como los bosques aleatorios o las redes neuronales profundas, están mal calibrados y necesitan una corrección.

## Definición

:::definicion[Calibración]
Un modelo que asigna probabilidad $\hat p(\mathbf{x})$ a la clase positiva está **calibrado** si para todo $p \in [0, 1]$
$$
P\big(Y = 1 \mid \hat p(\mathbf{X}) = p\big) = p.
$$
:::

:::definicion[Diagrama de confiabilidad y error de calibración esperado]
Se divide $[0, 1]$ en $B$ intervalos. Para el intervalo $b$, con $n_b$ casos, sean $\bar p_b$ el promedio de las probabilidades predichas y $\bar y_b$ la fracción de positivos. El **diagrama de confiabilidad** grafica los puntos $(\bar p_b, \bar y_b)$, y el **error de calibración esperado** es
$$
\text{ECE} = \sum_{b=1}^{B} \frac{n_b}{n}\,\lvert \bar p_b - \bar y_b \rvert.
$$
:::

:::nota[Qué representa cada elemento]
- $\bar p_b$ = el riesgo promedio que el modelo asignó a los pacientes del grupo $b$.
- $\bar y_b$ = la fracción de esos pacientes que fue readmitida.
- La diagonal = el lugar donde lo predicho coincide con lo observado.
:::

:::nota[Qué hace cada parámetro]
- **Modelo:** el calibrado sigue la diagonal; el sobreconfiado la cruza con pendiente menor que 1 y el subconfiado con pendiente mayor.
- **Recalibración:** Platt e isotónica acercan los puntos a la diagonal.
- **$B$, intervalos:** si aumenta, se ve más detalle pero cada punto tiene menos casos y más ruido.
- **$n$, casos:** si aumenta, los puntos se estabilizan.
:::

:::nota[Qué significa cada símbolo]
- $\hat p(\mathbf{x})$: probabilidad predicha; $Y$: clase real; $B$: número de intervalos; $b$: un intervalo.
- $n_b$: casos en el intervalo $b$; $\bar p_b$: probabilidad promedio predicha; $\bar y_b$: frecuencia observada; $n$: total.
:::

## Cómo usar la visualización

Cada círculo es un intervalo de probabilidad predicha: su posición horizontal es la probabilidad promedio y la vertical, la fracción observada de positivos; su tamaño crece con el número de casos, y la línea que lo une con la diagonal es su error. El panel da el error de calibración esperado antes y después de recalibrar. Los selectores eligen el modelo y el método; la mitad de los datos ajusta la recalibración y la otra mitad la evalúa. La vista abre con todos los casos de evaluación; con el botón de reinicio, la reproducción los agrega por lotes y los puntos del diagrama se asientan.

Observa la forma del modelo sobreconfiado y cambia al subconfiado. Reduce los casos a 300 y observa el ruido. Aplica una recalibración y compara el error de calibración.

## Ejemplo

Un modelo asignó 0.8 de riesgo a 50 pacientes y 0.2 a otros 50. Regresaron 30 de los primeros y 15 de los segundos.

1. Grupo de 0.8: frecuencia observada $30/50 = 0.6$, por debajo de lo predicho.
2. Grupo de 0.2: frecuencia observada $15/50 = 0.3$, por encima de lo predicho.
3. El patrón, menos de lo dicho arriba y más de lo dicho abajo, es el de un modelo sobreconfiado.
4. Error de calibración esperado: $\frac{50}{100}\lvert 0.8 - 0.6 \rvert + \frac{50}{100}\lvert 0.2 - 0.3 \rvert = 0.1 + 0.05 = 0.15$.
5. Un modelo que asignara 0.6 al primer grupo y 0.3 al segundo, con el mismo orden, estaría calibrado en estos datos: misma capacidad de ordenar, probabilidades confiables.

:::figura[Modelo subconfiado: los puntos quedan arriba de la diagonal en la zona alta y debajo en la baja, el patrón opuesto a la sobreconfianza.]{componente="MetricThreshold"}
```yaml
modo: calibracion
modelo: subconfiado
valores:
  n: 3000
  bins: 10
```
:::

## Propiedades

- **Independiente del orden:** calibración y discriminación son cosas distintas; un modelo puede ordenar perfecto y estar mal calibrado.
- **Se corrige sin perder el orden:** una transformación estrictamente creciente, como Platt, calibra sin cambiar el AUC; la isotónica puede reducirlo ligeramente por los empates que crea.
- **Componente de las reglas propias:** el término de fiabilidad de la puntuación de Brier es una medida de calibración.
- **Depende de la población:** si cambia la proporción de positivos, un modelo calibrado deja de estarlo.
- **El ECE depende de los intervalos:** con pocos casos por intervalo, el ECE de un modelo calibrado no es cero por puro azar.

:::figura[Recalibración isotónica: sobre el modelo sobreconfiado, la regresión isotónica ajustada en la mitad de los datos lleva los puntos de la otra mitad a la diagonal.]{componente="MetricThreshold"}
```yaml
modo: calibracion
modelo: sobreconfiado
metodo: isotonica
valores:
  n: 3000
  bins: 10
```
:::

## Errores comunes

- **Juzgar la calibración con la exactitud o el AUC.** Ninguna de las dos ve si las probabilidades son correctas.
- **Calibrar y evaluar con los mismos datos.** La corrección se ajusta en un conjunto y se evalúa en otro.
- **Leer como desvío real lo que es ruido.** Con pocos casos por intervalo, los puntos se alejan de la diagonal por azar.
- **Suponer que la calibración se conserva en otra población.** Un cambio en la frecuencia del evento desplaza todas las probabilidades.

:::figura[Pocos pacientes: con 300 casos y 10 intervalos, incluso el modelo calibrado muestra puntos lejos de la diagonal por azar.]{componente="MetricThreshold"}
```yaml
modo: calibracion
modelo: calibrado
valores:
  n: 300
  bins: 10
```
:::

## Conexiones

Explica el término de fiabilidad de la [[puntuacion-de-brier]] y parte del valor de la [[perdida-logaritmica]]. Se corrige con el [[escalamiento-de-platt]] o la [[regresion-isotonica]]. Es una afirmación sobre una [[probabilidad-condicional]], y es independiente de la capacidad de ordenar que mide el [[area-bajo-la-curva-roc-auc|AUC]].

## Formulario

:::formula[Condición de calibración]
$$
P\big(Y = 1 \mid \hat p(\mathbf{X}) = p\big) = p
$$

- $\hat p(\mathbf{X})$: probabilidad predicha; $Y$: clase real; $p$: cualquier valor entre 0 y 1.
:::

:::formula[Puntos del diagrama]
$$
\bar p_b = \frac{1}{n_b}\sum_{i \in b} \hat p_i, \qquad \bar y_b = \frac{1}{n_b}\sum_{i \in b} y_i
$$

- $b$: intervalo; $n_b$: casos en él; $\hat p_i$: probabilidad predicha; $y_i$: resultado.
:::

:::formula[Error de calibración esperado]
$$
\text{ECE} = \sum_{b=1}^{B} \frac{n_b}{n}\,\lvert \bar p_b - \bar y_b \rvert
$$

- $B$: número de intervalos; $n$: total de casos.
:::
