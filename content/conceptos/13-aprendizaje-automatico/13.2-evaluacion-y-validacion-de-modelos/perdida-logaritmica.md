---
id: perdida-logaritmica
titulo: Pérdida logarítmica
titulo_en: Log loss
alias:
  - entropía cruzada binaria
  - log loss
  - pérdida de verosimilitud negativa
modulo: 13
submodulo: '13.2'
orden: 13
nivel: basico
prerrequisitos:
  - funcion-de-perdida-en-aprendizaje-automatico
  - matriz-de-confusion
relaciones:
  - tipo: relacionado
    id: puntuacion-de-brier
etiquetas:
  - probabilidades
  - entropía cruzada
  - verosimilitud
  - sobreconfianza
  - regla de puntuación
resumen: >
  Promedio de menos el logaritmo de la probabilidad que el modelo asignó a la clase que ocurrió. Evalúa las
  probabilidades, no solo las decisiones, y castiga con dureza la seguridad equivocada.
formula: '\text{LL} = -\frac{1}{n}\sum_{i=1}^{n} \big[y_i \log \hat p_i + (1 - y_i)\log(1 - \hat p_i)\big]'
visualizacion:
  componente: MetricThreshold
  parametros:
    modo: calibracion
    modelo: sobreconfiado
    valores:
      n: 2000
      bins: 10
    casos:
      - nombre: 'Pronóstico de lluvia sobreconfiado'
        descripcion: 'Un modelo que exagera sus probabilidades hacia 0 y 1 acierta en el orden pero tiene pérdida logarítmica alta, porque se equivoca con mucha seguridad.'
        valores: {n: 2000, bins: 10}
      - nombre: 'Muchos casos'
        descripcion: 'Con 4000 casos la estimación de la pérdida y del diagrama se estabilizan.'
        valores: {n: 4000, bins: 10}
      - nombre: 'Pocos casos'
        descripcion: 'Con 200 casos los puntos del diagrama son ruidosos y la pérdida varía más entre muestras.'
        valores: {n: 200, bins: 5}
referencias:
  - clave: bishop
  - clave: murphy
  - clave: cover-thomas
publicado: true
---

## Intuición

Un servicio meteorológico anuncia la probabilidad de lluvia de cada día. Si dice 90 % y llueve, le fue bien; si dice 90 % y no llueve, le fue mal, y peor que si hubiera dicho 60 %. Para premiar los buenos pronósticos probabilísticos no basta contar aciertos: hay que mirar qué probabilidad se le dio a lo que realmente pasó.

La pérdida logarítmica hace justo eso: cada día suma menos el logaritmo de la probabilidad que el pronóstico asignó al resultado observado. Si a lo que pasó se le había dado probabilidad 1, el costo es cero. Si se le había dado 0.5, el costo es $\log 2 \approx 0.69$. Si se le había dado 0.01, el costo es $\log 100 \approx 4.6$: un solo error muy seguro pesa tanto como muchos aciertos tibios. En el límite, asignar probabilidad cero a algo que ocurre cuesta infinito.

Por eso la pérdida logarítmica castiga la sobreconfianza. Un modelo que exagera sus probabilidades hacia 0 y 1 puede ordenar bien los casos y aun así tener una pérdida mala. Es además la función que se minimiza al entrenar una regresión logística o una red neuronal de clasificación.

## Definición

:::definicion[Pérdida logarítmica]
Para clases $y_i \in \{0, 1\}$ y probabilidades predichas $\hat p_i = \hat P(Y_i = 1)$,
$$
\text{LL} = -\frac{1}{n}\sum_{i=1}^{n} \big[y_i \log \hat p_i + (1 - y_i)\log(1 - \hat p_i)\big].
$$
Es el promedio de $-\log$ de la probabilidad asignada a la clase observada y equivale a menos el logaritmo de la verosimilitud dividido entre $n$.
:::

Con $K$ clases y probabilidades $\hat p_{ic}$, se generaliza a $-\frac{1}{n}\sum_i \log \hat p_{i, y_i}$, la entropía cruzada.

:::nota[Qué representa cada elemento]
- $\hat p_i$ = la probabilidad de lluvia anunciada para el día $i$.
- $y_i$ = 1 si llovió y 0 si no.
- Cada término = la sorpresa del pronóstico ante lo que pasó.
:::

:::nota[Qué hace cada parámetro]
- **Modelo:** si es sobreconfiado, sus probabilidades se alejan de las reales hacia 0 y 1 y la pérdida sube; si es subconfiado, se acercan a 1/2 y la pérdida también sube, aunque menos.
- **Recalibración:** corregir las probabilidades con Platt o regresión isotónica baja la pérdida sin invertir el orden de los casos; la isotónica solo crea empates.
- **$n$, casos:** si aumenta, la estimación de la pérdida es más estable.
:::

:::nota[Qué significa cada símbolo]
- $y_i$: resultado observado; $\hat p_i$: probabilidad predicha de la clase 1; $n$: número de casos.
- $\log$: logaritmo natural; $K$: número de clases; $\hat p_{i, y_i}$: probabilidad asignada a la clase observada.
:::

## Cómo usar la visualización

El diagrama de confiabilidad agrupa los casos por la probabilidad predicha y grafica, para cada grupo, la frecuencia observada de la clase positiva; la diagonal es la calibración perfecta. El panel da la pérdida logarítmica, la puntuación de Brier y el error de calibración, calculados con la mitad de los datos que no se usa para recalibrar. Los selectores eligen el modelo de partida y la recalibración. La vista abre con todos los casos de evaluación; con el botón de reinicio, la reproducción los agrega por lotes y la pérdida se estabiliza.

Con el modelo sobreconfiado, observa que los puntos se alejan de la diagonal en los extremos y anota la pérdida. Aplica la regresión isotónica y observa cuánto baja. Cambia al modelo bien calibrado y compara.

## Ejemplo

Cuatro días con pronósticos de lluvia $0.9$, $0.6$, $0.2$ y $0.7$; llovió los dos primeros días y no los dos últimos.

1. Día 1: llovió con $\hat p = 0.9$; costo $-\log 0.9 \approx 0.105$.
2. Día 2: llovió con $\hat p = 0.6$; costo $-\log 0.6 \approx 0.511$.
3. Día 3: no llovió con $\hat p = 0.2$, así que la probabilidad de lo que pasó era $0.8$; costo $-\log 0.8 \approx 0.223$.
4. Día 4: no llovió con $\hat p = 0.7$; probabilidad de lo que pasó $0.3$, costo $-\log 0.3 \approx 1.204$.
5. Pérdida logarítmica: $(0.105 + 0.511 + 0.223 + 1.204)/4 \approx 0.511$. Si el día 4 se hubiera pronosticado $0.99$, su costo habría sido $-\log 0.01 \approx 4.6$, más que los otros tres juntos.

:::figura[Recalibración del modelo sobreconfiado: con regresión isotónica los puntos vuelven a la diagonal y la pérdida logarítmica baja.]{componente="MetricThreshold"}
```yaml
modo: calibracion
modelo: sobreconfiado
metodo: isotonica
valores:
  n: 2000
  bins: 10
```
:::

## Propiedades

- **Regla de puntuación propia:** su valor esperado se minimiza reportando las probabilidades verdaderas, así que no premia exagerar.
- **No acotada:** una probabilidad cercana a cero para algo que ocurre produce un costo enorme.
- **Referencia:** un pronóstico constante igual a la proporción de positivos $\pi$ tiene pérdida igual a la entropía $-\pi\log\pi - (1 - \pi)\log(1 - \pi)$.
- **Relación con la verosimilitud:** minimizarla es maximizar la verosimilitud del modelo.
- **Sensible a la calibración y al orden:** mejora tanto si se ordena mejor como si se calibra mejor.

:::figura[Modelo subconfiado: probabilidades comprimidas hacia 1/2 dejan los puntos por encima de la diagonal arriba y por debajo abajo; la pérdida es mayor que la de un modelo calibrado.]{componente="MetricThreshold"}
```yaml
modo: calibracion
modelo: subconfiado
valores:
  n: 2000
  bins: 10
```
:::

## Errores comunes

- **Recortar las probabilidades sin decirlo.** Muchos programas reemplazan 0 y 1 por valores muy cercanos para evitar el infinito; el resultado depende de ese recorte.
- **Compararla entre problemas con distinta prevalencia.** La pérdida de referencia cambia con la proporción de positivos.
- **Confundirla con la tasa de error.** Un modelo con más aciertos puede tener peor pérdida logarítmica si se equivoca con más seguridad.
- **Usar logaritmos en bases distintas sin aclararlo.** En base 2 se mide en bits y en base $e$ en nats; los valores difieren por un factor de $\log 2$.

:::figura[Modelo bien calibrado: los puntos siguen la diagonal y la pérdida logarítmica es la menor de los tres modelos.]{componente="MetricThreshold"}
```yaml
modo: calibracion
modelo: calibrado
valores:
  n: 2000
  bins: 10
```
:::

## Conexiones

Es la [[funcion-de-perdida-en-aprendizaje-automatico|función de pérdida]] logística aplicada a probabilidades, y evalúa algo que la [[matriz-de-confusion]] no ve: qué tan seguras son las predicciones. Se compara con la [[puntuacion-de-brier]], otra regla de puntuación, y es sensible a la [[calibracion-y-diagrama-de-confiabilidad|calibración]]. Su referencia es la entropía de una [[distribucion-de-bernoulli]].

## Formulario

:::formula[Pérdida logarítmica binaria]
$$
\text{LL} = -\frac{1}{n}\sum_{i=1}^{n} \big[y_i \log \hat p_i + (1 - y_i)\log(1 - \hat p_i)\big]
$$

- $y_i$: resultado, 0 o 1; $\hat p_i$: probabilidad predicha de la clase 1; $\log$: logaritmo natural.
:::

:::formula[Entropía cruzada con K clases]
$$
\text{LL} = -\frac{1}{n}\sum_{i=1}^{n} \log \hat p_{i, y_i}
$$

- $\hat p_{i, y_i}$: probabilidad que el modelo asignó a la clase observada del caso $i$.
:::

:::formula[Pérdida de referencia]
$$
\text{LL}_0 = -\pi\log\pi - (1 - \pi)\log(1 - \pi)
$$

- $\pi$: proporción de positivos; es la pérdida de pronosticar siempre $\pi$.
:::
