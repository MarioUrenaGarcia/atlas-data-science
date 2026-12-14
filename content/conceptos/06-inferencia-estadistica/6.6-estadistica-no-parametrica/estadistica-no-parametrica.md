---
id: estadistica-no-parametrica
titulo: Estadística no paramétrica
titulo_en: Nonparametric statistics
alias:
  - métodos libres de distribución
  - pruebas basadas en rangos
modulo: 6
submodulo: '6.6'
orden: 1
nivel: intermedio
prerrequisitos:
  - valor-p
  - mediana
etiquetas:
  - inferencia
  - no paramétrica
  - rangos
  - robustez
resumen: >
  Métodos de inferencia que no suponen una familia paramétrica para los datos: usan rangos, signos,
  permutaciones o suavizados, y siguen siendo válidos con colas pesadas o formas desconocidas.
formula: 'P_{H_0}(T \le t) \text{ no depende de la distribución } F \text{ de los datos}'
visualizacion:
  componente: RankTestLab
  parametros:
    modo: comparacion
    n: 15
    efecto: 1
    forma: cauchy
referencias:
  - clave: wasserman
  - clave: casella-berger
publicado: true
---

## Intuición

Una prueba t supone que las medias muestrales se comportan como normales. Con pocos datos y colas pesadas (tiempos de espera con algún cliente que esperó una hora, ingresos con algunos millonarios), ese supuesto falla: un solo valor extremo infla la desviación estándar y la prueba pierde casi toda su potencia, o rechaza con una frecuencia distinta de la anunciada.

La estadística no paramétrica cambia la pregunta para no depender de la forma de la distribución. En lugar de los valores usa su orden (rangos), de qué lado de un punto caen (signos) o todas las maneras de reasignar etiquetas (permutaciones). Bajo la hipótesis nula, la ley de esos estadísticos se calcula sin saber nada de la distribución de los datos: si los dos grupos vienen de la misma población, cualquier orden de las etiquetas es igual de probable.

El precio es pequeño. Cuando los datos sí son normales, las pruebas de rangos pierden poca potencia; cuando no lo son, pueden ganar mucha. El mismo espíritu se extiende a la estimación: las densidades y las curvas de regresión se estiman suavizando los datos, sin elegir una fórmula de antemano.

## Definición

:::definicion[Procedimiento libre de distribución]
Un estadístico de prueba $T(X_1, \dots, X_n)$ es **libre de distribución** bajo $H_0$ si su ley bajo la hipótesis nula es la misma para toda distribución continua $F$ de una clase amplia $\mathcal{F}$:
$$
P_F(T \le t) = P_G(T \le t) \quad \text{para todo } t \text{ y todo } F, G \in \mathcal{F} \text{ que cumplen } H_0.
$$
:::

Un **modelo no paramétrico** es una familia $\mathcal{F}$ que no se puede indexar con un número finito de parámetros, por ejemplo "todas las distribuciones continuas" o "todas las distribuciones simétricas alrededor de una mediana $\theta$". Los métodos no paramétricos son válidos en todo $\mathcal{F}$, no solo en una familia como la normal.

:::nota[Qué significa cada símbolo]
- $T$: estadístico de prueba; $X_1, \dots, X_n$: muestra; $t$: un valor posible de $T$.
- $F, G$: distribuciones de los datos; $P_F$: probabilidad cuando los datos siguen $F$.
- $\mathcal{F}$: clase de distribuciones admitidas por el modelo; $H_0$: hipótesis nula.
:::

## Cómo usar la visualización

Se simulan 300 experimentos con dos grupos de 15 datos. En cada uno se aplican la prueba t de Welch, que usa los valores, y la de Mann-Whitney, que usa los rangos. Las barras de la izquierda son la proporción de rechazos al 5 % cuando hay un desplazamiento real (potencia); las de la derecha, cuando no lo hay (nivel real, que debería estar cerca de 0.05).

Experimentos sugeridos:

1. Con la forma Cauchy, observar cómo la t casi nunca detecta el desplazamiento mientras los rangos lo detectan con frecuencia.
2. Cambiar a la forma normal: la t gana, pero la diferencia de potencia es pequeña.
3. Poner el desplazamiento en 0 y comparar los niveles reales con la línea de 0.05.

## Ejemplo

Un centro de atención mide el tiempo de espera (minutos) de 5 clientes con el sistema anterior y 5 con el nuevo: anterior 8, 11, 9, 14, 60; nuevo 4, 6, 7, 5, 3.

1. La prueba t de Welch ve medias de 20.4 y 5.0 min, pero el valor 60 infla la desviación del grupo anterior a 22.2 min; el estadístico vale $t = 1.54$ y el valor p es 0.20.
2. Con rangos, los 10 tiempos ordenados ponen a los 5 clientes del sistema nuevo en los rangos 1 a 5 y a los del anterior en los rangos 6 a 10. El 60 recibe solo el rango 10.
3. Si los dos sistemas fueran iguales, cada una de las $\binom{10}{5} = 252$ formas de repartir los rangos sería igual de probable; la separación total ocurre en 2 de ellas (una en cada sentido), así que el valor p de Mann-Whitney es $2/252 = 0.0079$.

:::figura[Esperas de dos sucursales con un cliente que esperó 60 minutos: el valor atípico recibe solo el rango más alto; Mann-Whitney da un valor p de 0.004 y la t de Welch, 0.137.]{componente="RankTestLab"}
```yaml
modo: rangos
grupos: 2
n: 6
efecto: 1.5
atipico: true
```
:::

## Propiedades

- **Validez con supuestos mínimos:** las pruebas de rangos y de permutación tienen nivel exacto $\alpha$ para cualquier distribución continua bajo $H_0$.
- **Eficiencia relativa alta:** frente a la t con datos normales, Mann-Whitney y Wilcoxon tienen eficiencia asintótica $3/\pi \approx 0.955$; con colas pesadas pueden superarla sin límite.
- **Invariancia:** los rangos no cambian con transformaciones monótonas (logaritmo, raíz), así que la conclusión no depende de la escala de medición.
- **Estimación no paramétrica:** las densidades por núcleo y la regresión local estiman funciones completas a cambio de una tasa de convergencia más lenta que la paramétrica.

:::figura[Datos normales: la t de Welch y Mann-Whitney tienen potencias muy parecidas, y las dos respetan el nivel de 0.05.]{componente="RankTestLab"}
```yaml
modo: comparacion
n: 15
efecto: 1
forma: normal
```
:::

## Errores comunes

- **Creer que "no paramétrico" significa "sin supuestos".** Las pruebas de rangos suponen independencia y, para comparar medianas, distribuciones de la misma forma.
- **Pensar que siempre son menos potentes.** Con datos normales pierden poco; con colas pesadas ganan mucho.
- **Usarlas para "arreglar" datos dependientes.** Un orden temporal o mediciones repetidas siguen requiriendo un diseño adecuado (pareado o por bloques).

:::figura[Sin desplazamiento y con datos contaminados: las dos pruebas rechazan cerca del 5 % de las veces (0.043 la t y 0.060 Mann-Whitney); la validez de la prueba de rangos no depende de la forma de los datos.]{componente="RankTestLab"}
```yaml
modo: comparacion
n: 15
efecto: 0
forma: contaminada
```
:::

## Conexiones

Las pruebas basadas en rangos incluyen la [[prueba-de-los-signos]], la [[prueba-de-rangos-con-signo-de-wilcoxon]], la [[prueba-u-de-mann-whitney]], la [[prueba-de-kruskal-wallis]] y la [[prueba-de-friedman]]. Las [[pruebas-de-permutacion]] generalizan la idea a cualquier estadístico. En estimación, la [[estimacion-de-densidad-por-kernel]] y la [[regresion-de-nadaraya-watson]] son los ejemplos centrales.

## Formulario

:::formula[Estadístico libre de distribución]
$$
P_F(T \le t) = P_G(T \le t) \quad \text{para todo } t \text{ y todo } F, G \in \mathcal{F} \text{ bajo } H_0
$$

- $T$: estadístico de prueba; $t$: valor posible de $T$.
- $F, G$: distribuciones de los datos dentro de la clase $\mathcal{F}$; $P_F$: probabilidad bajo $F$; $H_0$: hipótesis nula.
:::

:::formula[Valor p de una prueba de rangos exacta]
$$
p = \frac{\#\{\text{asignaciones de rangos con } T \text{ al menos tan extremo como } t_{\text{obs}}\}}{\#\{\text{asignaciones posibles}\}}
$$

- $\#$: número de elementos del conjunto; $t_{\text{obs}}$: valor observado del estadístico; las asignaciones son igualmente probables bajo $H_0$.
:::

:::formula[Eficiencia asintótica de las pruebas de rangos frente a la t con datos normales]
$$
\text{ERA} = \frac{3}{\pi} \approx 0.955
$$

- $\text{ERA}$: eficiencia relativa asintótica, el cociente de tamaños de muestra que dan la misma potencia; $\pi$: la constante 3.14159...
:::
