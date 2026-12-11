---
id: efectos-principales-e-interacciones
titulo: Efectos principales e interacciones
titulo_en: Main effects and interactions
alias:
  - interacción
  - efecto principal
  - gráfica de interacción
  - efecto simple
modulo: 5
submodulo: '5.2'
orden: 11
nivel: intermedio
prerrequisitos:
  - disenos-factoriales
relaciones:
  - tipo: relacionado
    id: paradoja-de-simpson
etiquetas:
  - interacción
  - diseño factorial
  - gráficas
  - interpretación
resumen: >
  El efecto principal de un factor es el cambio promedio de la respuesta al moverlo, promediando sobre
  los demás factores. Hay interacción cuando el efecto de un factor depende del nivel de otro.
formula: 'A = \bar{y}_{A+} - \bar{y}_{A-}, \qquad AB = \tfrac{1}{2}\left[(\mu_{22} - \mu_{21}) - (\mu_{12} - \mu_{11})\right]'
visualizacion:
  componente: FactorialLab
  parametros:
    modo: interaccion
    factorA:
      nombre: Nitrógeno
      niveles: [Sin, Con]
    factorB:
      nombre: Riego
      niveles: [Temporal, Con riego]
    medias:
      - [4.0, 5.0]
      - [5.5, 8.5]
    ajustarInteraccion: true
    variable: Rendimiento de maíz
    unidad: t/ha
referencias:
  - clave: montgomery-doe
    capitulo: '5'
publicado: true
---

## Intuición

Un experimento con maíz combina fertilización con nitrógeno (sí o no) y riego (temporal o con riego). Con temporal, el nitrógeno sube el rendimiento de 4.0 a 5.5 t/ha; con riego, de 5.0 a 8.5. El nitrógeno ayuda en ambos casos, pero mucho más cuando hay agua: sin agua, la planta no puede aprovecharlo. Eso es una **interacción**: el efecto de un factor depende del nivel del otro.

El **efecto principal** del nitrógeno resume su efecto promediando sobre los dos niveles de riego: $(1.5 + 3.5)/2 = 2.5$ t/ha. Es un buen resumen cuando los efectos simples se parecen; cuando la interacción es grande, el promedio esconde lo importante. En una gráfica de interacción, con un factor en el eje horizontal y una línea por nivel del otro, la interacción se ve directamente: líneas paralelas significan que no hay interacción; líneas que se abren o se cruzan, que sí la hay.

## Definición

:::definicion[Efectos principales e interacción en un factorial 2 por 2]
Sean $\mu_{ij}$ las medias de la respuesta con el factor $A$ en el nivel $i$ y el factor $B$ en el nivel $j$ ($i, j \in \{1, 2\}$). Los **efectos simples** de $A$ son $\mu_{2j} - \mu_{1j}$, uno por cada nivel $j$ de $B$. El **efecto principal** de $A$ es su promedio y la **interacción** $AB$ es la mitad de su diferencia:
$$
A = \tfrac{1}{2}\left[(\mu_{21} - \mu_{11}) + (\mu_{22} - \mu_{12})\right], \qquad AB = \tfrac{1}{2}\left[(\mu_{22} - \mu_{12}) - (\mu_{21} - \mu_{11})\right].
$$
El efecto principal de $B$ se define de forma simétrica.
:::

Con esta convención, la misma de los diseños $2^k$, el efecto principal de $A$ es la diferencia entre la media de las corridas con $A$ alto y con $A$ bajo, y la interacción es la diferencia entre la media de las corridas en una diagonal de la tabla y la otra. En general, con niveles $i$ y $j$, el término de interacción de cada celda es $\gamma_{ij} = \mu_{ij} - \bar{\mu}_{i\cdot} - \bar{\mu}_{\cdot j} + \bar{\mu}_{\cdot\cdot}$; si todos son cero, el modelo es **aditivo**.

:::nota[Qué significa cada símbolo]
- $\mu_{ij}$: media con $A$ en el nivel $i$ y $B$ en el nivel $j$.
- $\mu_{2j} - \mu_{1j}$: efecto simple de $A$ en el nivel $j$ de $B$.
- $A$: efecto principal de $A$; $AB$: interacción.
- $\bar{\mu}_{i\cdot}$, $\bar{\mu}_{\cdot j}$: medias marginales de la fila $i$ y la columna $j$; $\bar{\mu}_{\cdot\cdot}$: media general.
- $\gamma_{ij}$: término de interacción de la celda $(i, j)$.
:::

## Cómo usar la visualización

El eje horizontal tiene los dos niveles de nitrógeno y hay una línea por cada nivel de riego. Al reproducir aparecen las cuatro medias, las líneas, las medias marginales del nitrógeno (rombos), las del riego y por último la interacción, con el cálculo en el encabezado. El control de intensidad multiplica la parte de interacción de las medias.

Experimentos sugeridos:

- Lleva la intensidad a 0: las líneas se vuelven paralelas y la interacción vale 0, sin que cambien los efectos principales.
- Sube la intensidad a 2: las líneas se separan más y los efectos simples del nitrógeno se alejan entre sí.
- Compara en las lecturas los dos efectos simples del nitrógeno con su efecto principal.

## Ejemplo

Con las medias de la visualización:

1. Efectos simples del nitrógeno: con temporal $5.5 - 4.0 = 1.5$; con riego $8.5 - 5.0 = 3.5$ t/ha.
2. Efecto principal del nitrógeno: $(1.5 + 3.5)/2 = 2.5$ t/ha.
3. Efecto principal del riego: $\tfrac{1}{2}[(5.0 - 4.0) + (8.5 - 5.5)] = \tfrac{1}{2}(1 + 3) = 2$ t/ha.
4. Interacción: $\tfrac{1}{2}(3.5 - 1.5) = 1$ t/ha.
5. Lectura: el nitrógeno siempre ayuda, pero su efecto con riego más que duplica el efecto con temporal; recomendar "2.5 t/ha más con nitrógeno" sin mencionar el riego sería engañoso.

:::figura[Un caso sin interacción: dos pinturas y dos tiempos de secado tienen efectos que simplemente se suman. Las líneas son paralelas y la interacción es cero.]{componente="FactorialLab"}
```yaml
modo: interaccion
factorA:
  nombre: Tiempo de secado
  niveles: [2 horas, 4 horas]
factorB:
  nombre: Pintura
  niveles: [Acrílica, Esmalte]
medias:
  - [20, 26]
  - [28, 34]
variable: Dureza de la superficie
unidad: unidades Shore
```
:::

## Propiedades

- **Sin interacción, los efectos principales lo dicen todo:** las líneas son paralelas y cada factor suma lo mismo en cualquier nivel del otro.
- **Con interacción, los efectos principales son promedios** que pueden no describir a ninguna situación real.
- **Interacción cruzada:** los efectos simples pueden tener signos opuestos; entonces el efecto principal puede ser cero aunque el factor importe mucho.
- **La interacción es simétrica:** $AB$ también mide cuánto cambia el efecto de $B$ al cambiar $A$.

:::figura[Propiedad de la interacción cruzada: un anuncio en video funciona mejor en el celular y uno con texto en la computadora. Los dos efectos principales son cero y, sin embargo, cada factor cambia la respuesta en 10 puntos según el otro.]{componente="FactorialLab"}
```yaml
modo: interaccion
factorA:
  nombre: Dispositivo
  niveles: [Computadora, Celular]
factorB:
  nombre: Formato del anuncio
  niveles: [Texto, Video]
medias:
  - [60, 50]
  - [50, 60]
variable: Clics por cada mil vistas
unidad: clics
```
:::

## Errores comunes

- **Reportar solo efectos principales cuando hay interacción fuerte.** Se recomienda una acción promedio que no es la mejor en ningún caso.
- **Concluir que un factor no importa porque su efecto principal es cero**, sin revisar los efectos simples.
- **Confundir interacción con correlación entre factores.** En un diseño factorial los factores son independientes por construcción; la interacción es una propiedad de la respuesta, no de los factores.
- **Leer la interacción en escalas no aditivas sin cuidado:** efectos multiplicativos aparecen como interacción en la escala original y desaparecen en escala logarítmica.

:::figura[Error de descartar un factor por su efecto principal: en un vivero, el fertilizante A sube la altura de las plantas en suelo arcilloso y la baja en suelo arenoso. Su efecto principal es cero, pero en cada tipo de suelo el cambio es de 6 cm.]{componente="FactorialLab"}
```yaml
modo: interaccion
factorA:
  nombre: Fertilizante
  niveles: [B, A]
factorB:
  nombre: Suelo
  niveles: [Arcilloso, Arenoso]
medias:
  - [30, 36]
  - [36, 30]
variable: Altura de la planta
unidad: cm
```
:::

## Conexiones

Los efectos principales e interacciones son la forma de interpretar un [[disenos-factoriales|diseño factorial]]. Las interacciones cruzadas están emparentadas con la [[paradoja-de-simpson]], en la que una asociación cambia de signo al condicionar en otra variable. En los diseños fraccionados, algunas interacciones se confunden con efectos principales, y en la regresión aparecen como términos de producto entre variables.

## Formulario

:::formula[Efecto principal de A en un 2 por 2]
$$
A = \tfrac{1}{2}\left[(\mu_{21} - \mu_{11}) + (\mu_{22} - \mu_{12})\right]
$$

- $A$: efecto principal del factor $A$.
- $\mu_{ij}$: media con $A$ en el nivel $i$ y $B$ en el nivel $j$, con niveles 1 (bajo) y 2 (alto).
:::

:::formula[Interacción en un 2 por 2]
$$
AB = \tfrac{1}{2}\left[(\mu_{22} - \mu_{12}) - (\mu_{21} - \mu_{11})\right]
$$

- $AB$: interacción de $A$ y $B$; $\mu_{ij}$: media de la celda $(i, j)$.
- Es la mitad de la diferencia entre el efecto simple de $B$ con $A$ alto y con $A$ bajo, que es igual a la mitad de la diferencia entre los efectos simples de $A$.
:::

:::formula[Término de interacción de una celda]
$$
\gamma_{ij} = \mu_{ij} - \bar{\mu}_{i\cdot} - \bar{\mu}_{\cdot j} + \bar{\mu}_{\cdot\cdot}
$$

- $\gamma_{ij}$: parte de la media de la celda que no explican los efectos principales.
- $\mu_{ij}$: media de la celda; $\bar{\mu}_{i\cdot}$, $\bar{\mu}_{\cdot j}$: medias marginales; $\bar{\mu}_{\cdot\cdot}$: media general.
- El modelo es aditivo si $\gamma_{ij} = 0$ en todas las celdas.
:::
