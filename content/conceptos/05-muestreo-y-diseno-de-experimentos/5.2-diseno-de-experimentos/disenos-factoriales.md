---
id: disenos-factoriales
titulo: Diseños factoriales
titulo_en: Factorial designs
alias:
  - experimento factorial
  - diseño 2 a la k
  - factorial completo
modulo: 5
submodulo: '5.2'
orden: 10
nivel: intermedio
prerrequisitos:
  - diseno-completamente-aleatorizado
relaciones:
  - tipo: relacionado
    id: producto-cartesiano
etiquetas:
  - factores
  - niveles
  - diseño de experimentos
  - eficiencia
resumen: >
  Experimento en el que se prueban todas las combinaciones de los niveles de dos o más factores. Permite
  estimar el efecto de cada factor y sus interacciones con las mismas corridas.
formula: '\text{efecto}(w) = \bar{y}_{w+} - \bar{y}_{w-} = \frac{1}{2^{k-1}}\sum_{i=1}^{2^k} s_{iw}\,y_i'
visualizacion:
  componente: FactorialLab
  parametros:
    modo: cubo
    factores:
      - nombre: Temperatura
        niveles: ['180 °C', '210 °C']
      - nombre: Tiempo
        niveles: ['25 min', '35 min']
      - nombre: Levadura
        niveles: ['1 %', '2 %']
    respuestas: [41, 49, 43, 59, 45, 53, 47, 63]
    variable: Altura del pan
    unidad: mm
referencias:
  - clave: montgomery-doe
    capitulo: '5'
publicado: true
---

## Intuición

Una panadería quiere mejorar la altura de su pan y tiene tres perillas: la temperatura del horno, el tiempo de horneado y la cantidad de levadura. La forma intuitiva de experimentar es mover una perilla a la vez: fijar todo, probar dos temperaturas, quedarse con la mejor, luego probar dos tiempos, y así. Ese método gasta corridas y tiene un punto ciego: si la mejor temperatura depende del tiempo, nunca se descubre.

Un **diseño factorial** prueba todas las combinaciones. Con dos niveles por perilla son $2 \times 2 \times 2 = 8$ horneadas, que se pueden dibujar como los vértices de un cubo. Cada horneada sirve para estimar todos los efectos a la vez: para el efecto de la temperatura se comparan las cuatro horneadas calientes con las cuatro frías, y en esa comparación los otros factores aparecen equilibrados. Además, comparando cómo cambia el efecto de la temperatura según el tiempo, se estiman las interacciones.

## Definición

:::definicion[Diseño factorial]
Un **diseño factorial completo** con $k$ factores, el factor $\ell$ con $a_\ell$ niveles, tiene $\prod_\ell a_\ell$ combinaciones de tratamiento, y cada una se aplica a una o más unidades experimentales asignadas al azar. En el diseño $2^k$, cada factor tiene un nivel bajo ($-1$) y uno alto ($+1$), y hay $2^k$ combinaciones.
:::

Para un efecto $w$ (un factor como $A$ o un producto de factores como $AB$), el signo de la corrida $i$ es $s_{iw}$, el producto de los niveles codificados de los factores de $w$. El efecto estimado es la diferencia entre la media de las corridas con signo $+$ y la de las corridas con signo $-$:
$$
\text{efecto}(w) = \bar{y}_{w+} - \bar{y}_{w-} = \frac{1}{2^{k-1}}\sum_{i=1}^{2^k} s_{iw}\,y_i.
$$
Las columnas de signos de los $2^k - 1$ efectos son ortogonales entre sí, de modo que cada efecto se estima de forma independiente de los demás.

:::nota[Qué significa cada símbolo]
- $k$: número de factores; $a_\ell$: niveles del factor $\ell$.
- $2^k$: número de combinaciones con dos niveles por factor.
- $w$: un efecto, identificado por las letras de los factores que intervienen.
- $s_{iw}$: signo ($+1$ o $-1$) de la corrida $i$ para el efecto $w$.
- $y_i$: respuesta de la corrida $i$.
- $\bar{y}_{w+}$, $\bar{y}_{w-}$: medias de las corridas con signo positivo y negativo.
:::

## Cómo usar la visualización

Los vértices del cubo son las ocho horneadas, con la altura obtenida; los ejes son temperatura, tiempo y levadura. Al reproducir, el diseño recorre los siete efectos: en cada uno, los vértices azules tienen signo $+$ y los naranjas signo $-$, y el encabezado resta sus medias. Las barras de abajo acumulan los efectos estimados.

Experimentos sugeridos:

- En el efecto $A$, observa que la cara derecha del cubo (temperatura alta) es azul y la izquierda naranja.
- En el efecto $AB$, observa que los vértices azules quedan en diagonal: es la comparación de diagonales.
- Al terminar, compara las barras: temperatura, tiempo, levadura y la interacción de temperatura con tiempo son los efectos importantes.

## Ejemplo

Con las respuestas de la visualización, en orden estándar (la temperatura cambia más rápido):

1. Efecto de la temperatura: $\frac{49 + 59 + 53 + 63}{4} - \frac{41 + 43 + 45 + 47}{4} = 56 - 44 = 12$ mm.
2. Efecto del tiempo: $\frac{43 + 59 + 47 + 63}{4} - \frac{41 + 49 + 45 + 53}{4} = 53 - 47 = 6$ mm.
3. Efecto de la levadura: $\frac{45 + 53 + 47 + 63}{4} - \frac{41 + 49 + 43 + 59}{4} = 52 - 48 = 4$ mm.
4. Interacción temperatura por tiempo: signos $+$ en las corridas 1, 4, 5 y 8; $\frac{41 + 59 + 45 + 63}{4} - \frac{49 + 43 + 53 + 47}{4} = 52 - 48 = 4$ mm.
5. Con 8 corridas se estiman 7 efectos; un experimento de un factor a la vez necesitaría varias corridas por comparación y no estimaría las interacciones.

:::figura[Un factorial 2 a la 3 de una línea de pintura: la presión de la pistola, la distancia y la velocidad de la banda afectan el espesor de la capa.]{componente="FactorialLab"}
```yaml
modo: cubo
factores:
  - nombre: Presión
    niveles: ['2 bar', '3 bar']
  - nombre: Distancia
    niveles: ['20 cm', '30 cm']
  - nombre: Velocidad
    niveles: ['1 m/s', '2 m/s']
respuestas: [62, 70, 54, 61, 50, 59, 43, 50]
variable: Espesor de la capa
unidad: µm
```
:::

## Propiedades

- **Eficiencia:** todas las corridas participan en la estimación de cada efecto.
- **Ortogonalidad:** las columnas de signos no se correlacionan, así que cada efecto se estima sin interferencia de los demás.
- **Detecta interacciones**, que un experimento de un factor a la vez no puede ver.
- **Crece exponencialmente:** con $k$ factores hacen falta $2^k$ corridas; con muchos factores se recurre a los diseños fraccionados.

:::figura[Propiedad de detectar interacciones: el catalizador solo mejora el rendimiento a temperatura alta. Variando un factor a la vez, a temperatura baja, se concluiría que el catalizador no sirve.]{componente="FactorialLab"}
```yaml
modo: interaccion
factorA:
  nombre: Temperatura
  niveles: [Baja, Alta]
factorB:
  nombre: Catalizador
  niveles: [Sin, Con]
medias:
  - [60, 61]
  - [66, 78]
variable: Rendimiento
unidad: '%'
```
:::

## Errores comunes

- **Variar un factor a la vez** creyendo que es más cuidadoso: usa más corridas por efecto estimado y deja fuera las interacciones.
- **No aleatorizar el orden de las corridas.** Si el horno se calienta a lo largo del día, hornear primero todas las combinaciones frías confunde la temperatura con la hora.
- **Interpretar como importantes efectos que son solo ruido.** Sin réplicas, todos los efectos se estiman, pero algunos son pura variación; se necesita una estimación del error o una gráfica de efectos para distinguirlos.

:::figura[Error de tomar ruido por efecto: en esta línea de llenado ningún factor tiene efecto real y las respuestas solo varían por azar; aun así, todos los efectos estimados salen distintos de cero.]{componente="FactorialLab"}
```yaml
modo: cubo
factores:
  - nombre: Velocidad
    niveles: [Baja, Alta]
  - nombre: Boquilla
    niveles: [Corta, Larga]
  - nombre: Turno
    niveles: [Mañana, Tarde]
respuestas: [500.4, 499.1, 500.9, 499.8, 500.2, 501.0, 499.5, 500.3]
variable: Contenido del envase
unidad: ml
```
:::

## Conexiones

Las combinaciones de un diseño factorial son el [[producto-cartesiano]] de los niveles de los factores, y su número se cuenta con el [[principio-del-producto]]. Cada combinación se trata como un tratamiento de un [[diseno-completamente-aleatorizado]]. La interpretación de los efectos se desarrolla en efectos principales e interacciones, y cuando el número de corridas crece demasiado se usan los diseños factoriales fraccionados.

## Formulario

:::formula[Número de combinaciones]
$$
\prod_{\ell=1}^{k} a_\ell, \qquad 2^k \text{ con dos niveles por factor}
$$

- $\prod$: producto; $k$: número de factores; $a_\ell$: niveles del factor $\ell$.
- Con dos niveles por factor, el número de combinaciones es $2^k$.
:::

:::formula[Efecto estimado en un diseño 2 a la k]
$$
\text{efecto}(w) = \bar{y}_{w+} - \bar{y}_{w-} = \frac{1}{2^{k-1}}\sum_{i=1}^{2^k} s_{iw}\,y_i
$$

- $w$: el efecto, por ejemplo $A$ o $AB$; $k$: número de factores.
- $\bar{y}_{w+}$, $\bar{y}_{w-}$: medias de las corridas con signo $+$ y con signo $-$ en la columna de $w$.
- $s_{iw}$: signo de la corrida $i$ en la columna del efecto $w$; $y_i$: respuesta de la corrida $i$.
:::

:::formula[Signo de una interacción]
$$
s_{i,AB} = s_{iA}\,s_{iB}
$$

- $s_{iA}$, $s_{iB}$: signos de la corrida $i$ en las columnas de $A$ y $B$.
- $s_{i,AB}$: signo de la interacción, el producto de los signos de los factores que la forman.
:::
