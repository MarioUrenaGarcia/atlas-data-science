---
id: hiperparametros-del-bosque-aleatorio
titulo: Hiperparámetros del bosque aleatorio
titulo_en: Random forest hyperparameters
alias:
  - mtry
  - número de árboles
  - max_features
  - ajuste del bosque aleatorio
modulo: 13
submodulo: '13.7.1'
orden: 3
nivel: intermedio
prerrequisitos:
  - algoritmo-del-bosque-aleatorio
relaciones:
  - tipo: relacionado
    id: sobreajuste-y-subajuste
  - tipo: relacionado
    id: busqueda-en-rejilla-de-hiperparametros
  - tipo: relacionado
    id: curvas-de-validacion
etiquetas:
  - métodos de ensamble
  - hiperparámetros
  - número de árboles
  - profundidad
  - variables por corte
resumen: >
  Los valores que controlan un bosque aleatorio: número de árboles, variables sorteadas por corte,
  profundidad máxima y tamaño mínimo de hoja, y cómo cada uno cambia la frontera y el error.
formula: 'B,\quad m \in \{1, \dots, p\},\quad d_{\max},\quad n_{\min}'
visualizacion:
  componente: RandomForestLab
  parametros:
    modo: hiperparametros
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

Un bosque aleatorio tiene pocos controles y cada uno actúa sobre una parte distinta del método. El número de árboles es como el número de personas en una encuesta: más personas dan un resultado más estable, y pasado cierto punto agregar más casi no cambia nada, pero nunca empeora.

La profundidad máxima y el tamaño mínimo de hoja deciden qué tan detallado es cada árbol. Árboles profundos con hojas pequeñas dibujan fronteras finas; árboles cortos o con hojas grandes dibujan fronteras gruesas que pueden pasar por alto la forma real de las clases. En un bosque conviene que los árboles sean detallados, porque el voto se encarga de suavizar sus excesos.

El número de variables sorteadas en cada corte regula qué tan distintos son los árboles entre sí. Si se sortean pocas, los árboles se parecen menos y el voto reduce más la varianza, pero cuando hay muchas variables irrelevantes es fácil que un corte solo pueda elegir entre variables inútiles. Ajustar el bosque consiste sobre todo en encontrar ese equilibrio.

## Definición

:::definicion[Hiperparámetros principales]
- **Número de árboles $B$.** Cantidad de árboles que votan. El error de prueba converge al crecer $B$.
- **Variables por corte $m$.** Número de variables, entre $1$ y $p$, sorteadas en cada nodo. Valores usuales: $\lfloor\sqrt{p}\rfloor$ en clasificación y $\lfloor p/3\rfloor$ en regresión; $m = p$ da bagging.
- **Profundidad máxima $d_{\max}$.** Número máximo de cortes en cualquier camino de la raíz a una hoja.
- **Tamaño mínimo de hoja $n_{\min}$.** Número mínimo de ejemplos, con repeticiones, en cada hijo de un corte.
:::

$B$ controla solo la estabilidad del voto; $m$ controla la correlación entre árboles; $d_{\max}$ y $n_{\min}$ controlan el sesgo y la varianza de cada árbol. Como la predicción no depende del orden de los árboles, un bosque con $B$ árboles contiene a los bosques con menos árboles, y el error fuera de bolsa permite comparar valores sin separar un conjunto de validación.

:::nota[Qué significa cada símbolo]
- $B$: número de árboles del bosque.
- $p$: número de variables; $m$: variables sorteadas en cada corte; $\lfloor \cdot \rfloor$: parte entera.
- $d_{\max}$: profundidad máxima de cada árbol; la raíz tiene profundidad 0.
- $n_{\min}$: número mínimo de ejemplos en cada hoja, en la visualización "Puntos mínimos por hoja".
:::

## Cómo usar la visualización

Los cuatro controles cambian el bosque en vivo sobre 200 puntos de dos lunas entrelazadas: el fondo sombrea la clase que gana la votación y es más intenso donde el voto es más unánime. Los valores comparan el error de entrenamiento, el error fuera de bolsa y el error en 600 puntos de prueba, además del número promedio de hojas por árbol.

Con los valores iniciales, 50 árboles de profundidad hasta 15, el error de entrenamiento es 0.0 %, el fuera de bolsa 8.0 % y el de prueba 8.7 %. Baja la profundidad a 2: la frontera se vuelve de pocos escalones y el error de prueba sube a 12.0 %. Sube los puntos mínimos por hoja a 20: el fondo se suaviza y el error de entrenamiento deja de ser 0. Baja los árboles a 1 y observa los bordes dentados de un árbol aislado.

## Ejemplo

Un equipo de mantenimiento clasifica lecturas de dos sensores de una máquina como normales o anómalas, con 200 lecturas etiquetadas. Para elegir la profundidad máxima compara el error fuera de bolsa de bosques de 50 árboles con $m = 1$:

| $d_{\max}$ | 1 | 2 | 3 | 4 | 6 | 8 | 15 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| error fuera de bolsa | 23.0 % | 15.0 % | 12.5 % | 10.5 % | 9.5 % | 8.5 % | 8.0 % |
| error de prueba | 22.5 % | 12.0 % | 10.5 % | 10.8 % | 8.3 % | 8.5 % | 8.7 % |

1. El error fuera de bolsa baja de 23.0 % con un corte por árbol a 8.0 % con árboles de hasta 15 niveles, que en la práctica se detienen en 8 niveles en promedio porque sus hojas ya son puras.
2. Se elige $d_{\max} = 15$, el mínimo del error fuera de bolsa.
3. Con 600 lecturas nuevas el error es 8.7 %, muy cerca del 8.0 % estimado. Con $d_{\max} = 2$ habría sido 12.0 %.

:::figura[Las lecturas de sensores con árboles de profundidad 2: cada árbol solo tiene unas 4 hojas, la frontera queda en pocos escalones y el error de prueba sube a 12.0 %, contra 8.7 % con árboles profundos.]{componente="RandomForestLab"}
```yaml
modo: hiperparametros
conjunto: lunas
profundidad: 2
semilla: 4
clases:
  - normal
  - anómala
variables:
  - sensor 1
  - sensor 2
contexto: Cada punto es una lectura de los dos sensores de la máquina.
```
:::

## Propiedades

- **Tamaño mínimo de hoja.** Subir $n_{\min}$ produce hojas más grandes y fronteras más suaves. Con $n_{\min} = 20$ los árboles tienen 7.3 hojas en promedio, el error de entrenamiento sube a 8.5 % y el de prueba a 10.3 %: en estos datos el suavizado cuesta precisión.

:::figura[Hojas de al menos 20 puntos: cada árbol tiene en promedio 7.3 hojas, la frontera se suaviza y el error de prueba sube de 8.7 % a 10.3 %.]{componente="RandomForestLab"}
```yaml
modo: hiperparametros
conjunto: lunas
hojaMinima: 20
semilla: 4
```
:::

- **Variables por corte con variables irrelevantes.** Si a las dos variables útiles se agregan cuatro de puro ruido ($p = 6$), con $m = 1$ cada corte tiene probabilidad $4/6$ de solo poder elegir ruido: los árboles crecen a 33.6 hojas en promedio y el error de prueba es 10.8 %. Con $m = 3$ casi siempre hay una variable útil disponible y el error baja a 8.3 %.

:::figura[Dos variables útiles y cuatro de ruido con m = 1: muchos cortes solo pueden usar ruido, los árboles crecen a 33.6 hojas y el error de prueba es 10.8 %.]{componente="RandomForestLab"}
```yaml
modo: hiperparametros
conjunto: lunas
extras:
  - ruido
  - ruido
  - ruido
  - ruido
mtry: 1
semilla: 4
```
:::

:::figura[Los mismos datos con m = 3 variables por corte: casi siempre hay una variable útil entre las sorteadas y el error de prueba baja a 8.3 %.]{componente="RandomForestLab"}
```yaml
modo: hiperparametros
conjunto: lunas
extras:
  - ruido
  - ruido
  - ruido
  - ruido
mtry: 3
semilla: 4
```
:::

- **Probabilidad de sortear solo variables irrelevantes.** Con $q$ variables irrelevantes entre $p$, la probabilidad de que las $m$ sorteadas sean todas irrelevantes es $\binom{q}{m}\big/\binom{p}{m}$. Con $p = 6$, $q = 4$: vale $4/6 = 0.667$ para $m = 1$ y $\binom{4}{3}/\binom{6}{3} = 4/20 = 0.2$ para $m = 3$.
- **El número de árboles solo estabiliza.** El error se estabiliza al crecer $B$ y no aumenta; basta tomar $B$ suficientemente grande para que el error fuera de bolsa deje de cambiar.

## Errores comunes

- **Elegir hiperparámetros con el error de entrenamiento.** Con árboles profundos el bosque clasifica bien casi todos los puntos de entrenamiento (0.0 % con los valores iniciales), sin importar si generaliza. Se debe usar el error fuera de bolsa o validación cruzada.
- **Usar pocos árboles para "evitar el sobreajuste".** Reducir $B$ no simplifica la frontera, solo la hace más ruidosa. Con un solo árbol el error de prueba es 14.7 %, contra 8.7 % con 50.

:::figura[Un bosque de un solo árbol: la frontera tiene bordes dentados y el error de prueba es 14.7 %, contra 8.7 % con 50 árboles. Menos árboles no significa un modelo más simple.]{componente="RandomForestLab"}
```yaml
modo: hiperparametros
conjunto: lunas
arboles: 1
semilla: 4
```
:::

- **Fijar $m = p$ por costumbre.** Con $m = p$ el método es bagging y pierde la decorrelación entre árboles que distingue al bosque aleatorio.

## Conexiones

Los hiperparámetros actúan sobre los pasos del [[algoritmo-del-bosque-aleatorio]]: $B$ sobre la votación, $m$ sobre el sorteo de variables y $d_{\max}$, $n_{\min}$ sobre el crecimiento de cada árbol. Profundidad y tamaño de hoja trasladan al bosque el balance de [[sobreajuste-y-subajuste]] de un árbol. Para ajustarlos se usa el [[error-fuera-de-bolsa]] o, con más costo, una [[busqueda-en-rejilla-de-hiperparametros]] con validación cruzada; las [[curvas-de-validacion]] muestran el error contra un solo hiperparámetro, como en la tabla del ejemplo. La razón por la que $m$ importa está en la fórmula de la varianza del [[bosque-aleatorio]].

## Formulario

:::formula[Valores usuales de variables por corte]
$$
m = \lfloor\sqrt{p}\rfloor \ \text{(clasificación)}, \qquad m = \lfloor p/3 \rfloor \ \text{(regresión)}, \qquad m = p \ \text{(bagging)}
$$

- $p$: número total de variables; $m$: variables sorteadas en cada corte; $\lfloor \cdot \rfloor$: parte entera.
:::

:::formula[Probabilidad de sortear solo variables irrelevantes]
$$
P(\text{todas irrelevantes}) = \frac{\binom{q}{m}}{\binom{p}{m}}
$$

- $p$: número de variables; $q$: cuántas de ellas son irrelevantes; $m$: variables sorteadas sin reemplazo en un corte.
- $\binom{a}{b}$: número de formas de elegir $b$ objetos entre $a$.
:::

:::formula[Hiperparámetros del bosque]
$$
B, \quad m \in \{1, \dots, p\}, \quad d_{\max}, \quad n_{\min}
$$

- $B$: número de árboles; $m$: variables por corte.
- $d_{\max}$: profundidad máxima de un árbol; $n_{\min}$: número mínimo de ejemplos por hoja.
:::
