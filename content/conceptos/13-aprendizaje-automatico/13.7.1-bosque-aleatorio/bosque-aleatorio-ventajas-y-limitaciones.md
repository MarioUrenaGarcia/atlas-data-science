---
id: bosque-aleatorio-ventajas-y-limitaciones
titulo: Ventajas y limitaciones del bosque aleatorio
titulo_en: Random forest strengths and limitations
alias:
  - cuándo usar un bosque aleatorio
  - bosque aleatorio contra boosting
  - bosque aleatorio contra un árbol
modulo: 13
submodulo: '13.7.1'
orden: 6
nivel: intermedio
prerrequisitos:
  - hiperparametros-del-bosque-aleatorio
  - importancia-de-variables-en-bosques-aleatorios
relaciones:
  - tipo: relacionado
    id: teorema-de-no-hay-almuerzo-gratis
  - tipo: relacionado
    id: sesgo-inductivo
etiquetas:
  - métodos de ensamble
  - comparación de modelos
  - estabilidad
  - fronteras de decisión
  - boosting
resumen: >
  Qué gana el bosque aleatorio frente a un árbol de decisión y frente al boosting (estabilidad,
  pocos ajustes, error fuera de bolsa) y qué no resuelve: fronteras oblicuas, extrapolación y costo.
formula: '\Pr\big(\hat{f}^{(1)}(\mathbf{x}) \ne \hat{f}^{(2)}(\mathbf{x})\big)'
visualizacion:
  componente: RandomForestLab
  parametros:
    modo: comparacion
    conjunto: lunas
    semilla: 4
referencias:
  - clave: hastie-esl
    capitulo: '15'
  - clave: james-isl
    capitulo: '8'
publicado: true
---

## Intuición

Elegir un modelo es como elegir un vehículo: ninguno es el mejor para todo. Un árbol de decisión es una bicicleta, fácil de entender y de explicar, pero inestable: con otra muestra de datos dibuja otra frontera. El bosque aleatorio es una camioneta confiable que funciona bien casi en cualquier camino con muy pocos ajustes. El boosting es un auto de carreras: con una buena afinación suele ganar, pero si se ajusta mal se sale de la pista.

El bosque gana estabilidad porque promedia árboles distintos, y la estabilidad se traduce en precisión cuando el problema principal de los árboles es su varianza. Pero el bosque conserva los rasgos de sus piezas: como cada árbol corta solo con líneas paralelas a los ejes, una frontera diagonal se aproxima con escalones; como cada hoja predice un valor visto en el entrenamiento, el bosque no puede predecir fuera del rango de los datos. Y cien árboles ocupan memoria y tardan más en responder que uno.

## Definición

:::definicion[Estabilidad de un modelo]
Sean $\hat{f}^{(1)}$ y $\hat{f}^{(2)}$ dos modelos del mismo tipo entrenados con dos muestras independientes de la misma población. La inestabilidad en un punto $\mathbf{x}$ es la probabilidad de que predigan clases distintas,
$$
\Pr\big(\hat{f}^{(1)}(\mathbf{x}) \ne \hat{f}^{(2)}(\mathbf{x})\big),
$$
y se estima con la fracción de puntos de prueba en que los dos modelos no coinciden.
:::

Comparados con un solo árbol, el bosque y el boosting son ensambles, pero reducen errores distintos. El bosque promedia árboles profundos entrenados en paralelo y reduce sobre todo la varianza. El boosting, por ejemplo AdaBoost, entrena árboles poco profundos en secuencia, cada uno enfocado en los ejemplos que los anteriores clasificaron mal, y reduce sobre todo el sesgo; por eso necesita ajustar el número de rondas y la profundidad con más cuidado.

:::nota[Qué significa cada símbolo]
- $\mathbf{x}$: punto que se clasifica.
- $\hat{f}^{(1)}$, $\hat{f}^{(2)}$: el mismo tipo de modelo entrenado con dos muestras independientes.
- $\Pr(\cdot)$: probabilidad, tomada sobre las dos muestras de entrenamiento.
:::

## Cómo usar la visualización

Los tres paneles muestran, con los mismos 200 puntos, las regiones de un árbol profundo, de un bosque aleatorio y de AdaBoost con árboles de profundidad 2. Cada modelo se entrena también con una segunda muestra de 200 puntos de la misma población, y los valores dan la fracción de puntos de prueba cuya clase predicha cambia: su inestabilidad. El control fija el número de árboles del bosque y de rondas de AdaBoost.

Con la semilla inicial y 100 árboles, el error de prueba es 9.5 % para el árbol, 8.0 % para el bosque y 9.3 % para AdaBoost; con otra muestra, el árbol cambia de opinión en 12.5 % de los puntos, el bosque en 8.2 % y AdaBoost en 13.3 %. Observa las islas pequeñas del árbol, que el bosque elimina. Baja el control a 1 y compara cómo crece la inestabilidad del bosque.

## Ejemplo

Una planta potabilizadora clasifica muestras de agua como dentro o fuera de norma a partir de su pH y su turbidez estandarizados; la norma corresponde a una región central. Se comparan los tres modelos con 200 muestras de entrenamiento y 600 de prueba.

| modelo | error de prueba | cambia con otra muestra |
| --- | --- | --- |
| un árbol | 18.3 % | 20.0 % |
| bosque aleatorio, 100 árboles | 16.8 % | 13.7 % |
| AdaBoost, 100 rondas de profundidad 2 | 15.3 % | 13.0 % |

1. El bosque mejora al árbol en 1.5 puntos de error y reduce su inestabilidad de 20.0 % a 13.7 %.
2. AdaBoost es todavía 1.5 puntos más preciso en este caso: su frontera curva se adapta mejor al borde de la región central.
3. Si la planta necesita un modelo que funcione sin ajustes y estable entre lotes, el bosque es una buena opción; si puede invertir en ajustar el boosting, este puede ganar.

:::figura[Muestras de agua dentro o fuera de norma: error de prueba 18.3 % para el árbol, 16.8 % para el bosque y 15.3 % para AdaBoost; con otra muestra el árbol cambia 20.0 % de sus predicciones y el bosque 13.7 %.]{componente="RandomForestLab"}
```yaml
modo: comparacion
conjunto: circulo
ruido: 0.15
semilla: 4
clases:
  - fuera de norma
  - dentro de norma
variables:
  - pH
  - turbidez
contexto: Cada punto es una muestra de agua; la norma corresponde a la región central.
```
:::

## Propiedades

- **Ventajas.** Pocos hiperparámetros y valores por omisión que suelen funcionar; no requiere estandarizar variables, porque los cortes solo dependen del orden; capta interacciones sin especificarlas; da el error fuera de bolsa y medidas de importancia sin costo extra; los árboles se entrenan en paralelo.
- **Interacciones sin ajuste.** En un tablero de cuatro cuadrantes la clase depende de la combinación de las dos variables. El bosque llega a 14.7 % de error sin ningún ajuste, mientras que AdaBoost con árboles de un solo corte no aprende nada: 50.5 %, el error de adivinar.

:::figura[Tablero de cuatro cuadrantes: un corte aislado no separa nada. El bosque de árboles profundos logra 14.7 % de error y AdaBoost con árboles de un solo corte se queda en 50.5 %.]{componente="RandomForestLab"}
```yaml
modo: comparacion
conjunto: tablero
ruido: 0.15
profundidad: 1
semilla: 4
```
:::

- **Fronteras en escalera.** Cada corte es paralelo a un eje, así que una frontera diagonal se aproxima con escalones. Promediar muchos árboles suaviza los escalones, de 8.2 % de error del árbol a 5.8 % del bosque, pero la frontera sigue hecha de segmentos horizontales y verticales.

:::figura[Clases separadas por la diagonal x₂ = x₁: el árbol la aproxima con escalones grandes (8.2 % de error) y el bosque con escalones finos (5.8 %), sin llegar a dibujar una recta.]{componente="RandomForestLab"}
```yaml
modo: comparacion
conjunto: diagonal
ruido: 0.1
semilla: 4
```
:::

- **No extrapola.** En regresión cada hoja predice un promedio de valores observados, así que el bosque nunca predice valores mayores que el máximo ni menores que el mínimo del entrenamiento.
- **Costo de memoria y respuesta.** Guardar y evaluar cien árboles profundos cuesta del orden de cien veces más que un árbol; en aplicaciones con límites estrictos de tiempo de respuesta puede ser un problema.
- **Menos interpretable que un árbol.** Un árbol se puede dibujar y seguir; el bosque solo se resume con importancias y gráficas de dependencia.

## Errores comunes

- **Suponer que el bosque siempre supera al boosting.** En el ejemplo del agua AdaBoost es 1.5 puntos más preciso. Ninguno domina en todos los problemas; conviene compararlos con validación.
- **Esperar que el bosque dibuje fronteras oblicuas o curvas exactas.** Solo puede aproximarlas con cortes paralelos a los ejes; si se sabe que la frontera es lineal, un modelo lineal puede ser mejor con menos datos.
- **Usar un bosque para extrapolar una tendencia.** Para pronosticar fuera del rango observado, por ejemplo ventas que crecen cada año, el bosque repite el último nivel visto.
- **Confundir error de entrenamiento 0 con sobreajuste dañino.** Los tres modelos del panel tienen 0.0 % de error de entrenamiento, pero el bosque es el más estable; el error que importa es el de datos nuevos.

## Conexiones

Las ventajas del bosque provienen de la reducción de varianza explicada en [[bosque-aleatorio]] y de sus pocos [[hiperparametros-del-bosque-aleatorio]], y su interpretación se apoya en la [[importancia-de-variables-en-bosques-aleatorios]]. Sus limitaciones reflejan el [[sesgo-inductivo]] de los cortes paralelos a los ejes, y la comparación con el boosting ilustra el [[teorema-de-no-hay-almuerzo-gratis]]: ningún método es el mejor para todos los problemas. La estimación del error sin datos aparte está en [[error-fuera-de-bolsa]].

## Formulario

:::formula[Inestabilidad de un modelo]
$$
\Pr\big(\hat{f}^{(1)}(\mathbf{x}) \ne \hat{f}^{(2)}(\mathbf{x})\big) \approx \frac{1}{N}\sum_{k=1}^{N} \mathbf{1}\{\hat{f}^{(1)}(\mathbf{x}_k) \ne \hat{f}^{(2)}(\mathbf{x}_k)\}
$$

- $\hat{f}^{(1)}$, $\hat{f}^{(2)}$: el mismo modelo entrenado con dos muestras independientes.
- $\mathbf{x}_k$: puntos de prueba; $N$: número de puntos de prueba; $\mathbf{1}\{\cdot\}$: indicadora.
:::

:::formula[Voto ponderado de AdaBoost]
$$
\hat{f}(\mathbf{x}) = \operatorname{signo}\Big(\sum_{r=1}^{R} \alpha_r\, h_r(\mathbf{x})\Big), \qquad \alpha_r = \frac{1}{2}\log\frac{1 - e_r}{e_r}
$$

- $R$: número de rondas; $h_r(\mathbf{x}) \in \{-1, 1\}$: clase que vota el árbol de la ronda $r$.
- $e_r$: error ponderado de ese árbol; $\alpha_r$: peso de su voto; $\log$: logaritmo natural.
:::

:::formula[Voto del bosque]
$$
\hat{f}_B(\mathbf{x}) = \operatorname{moda}\{\hat{f}_1(\mathbf{x}), \dots, \hat{f}_B(\mathbf{x})\}
$$

- $\hat{f}_b(\mathbf{x})$: clase votada por el árbol $b$; $B$: número de árboles, todos con el mismo peso.
:::
