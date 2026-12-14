---
id: funcion-de-influencia
titulo: Función de influencia
titulo_en: Influence function
alias:
  - curva de influencia
  - curva de sensibilidad
modulo: 6
submodulo: '6.8'
orden: 3
nivel: intermedio
prerrequisitos:
  - robustez-estadistica
etiquetas:
  - robustez
  - influencia
  - teoría asintótica
resumen: >
  Mide cuánto cambia un estimador cuando se agrega una fracción infinitesimal de datos en el punto z.
  Si está acotada, ningún dato aislado puede arrastrar al estimador; también da su varianza asintótica.
formula: '\operatorname{IF}(z; T, F) = \lim_{\varepsilon \to 0} \frac{T\big((1-\varepsilon)F + \varepsilon\delta_z\big) - T(F)}{\varepsilon}'
visualizacion:
  componente: RobustnessLab
  parametros:
    modo: influencia
    n: 20
referencias:
  - clave: wasserman
  - clave: casella-berger
publicado: true
---

## Intuición

A una muestra de 20 paquetes se le agrega uno más, de peso $z$, y se observa cuánto cambia el estimador. Si se mueve $z$ de muy ligero a muy pesado, la media cambia en proporción a $z$: un paquete de una tonelada la arrastra sin límite. La mediana cambia muy poco y solo según de qué lado del centro caiga el paquete nuevo. El estimador de Huber se comporta como la media para paquetes normales y como la mediana para paquetes extremos. La bicuadrada de Tukey va más allá: un paquete absurdamente pesado deja de influir por completo.

La función de influencia es la versión teórica de ese experimento: el efecto de agregar una cantidad infinitesimal de datos en $z$, por unidad de contaminación. Describe la robustez local, cuánto puede sesgar al estimador un poco de contaminación, y también su precisión, porque la varianza asintótica del estimador es el promedio del cuadrado de su influencia.

## Definición

:::definicion[Función de influencia]
Para un estimador que se escribe como funcional $T(F)$ de la distribución,
$$
\operatorname{IF}(z; T, F) = \lim_{\varepsilon \to 0} \frac{T\big((1-\varepsilon)F + \varepsilon\delta_z\big) - T(F)}{\varepsilon},
$$
donde $\delta_z$ es la distribución que pone toda la masa en $z$. Su versión en muestra finita es la **curva de sensibilidad**
$$
\operatorname{SC}_n(z) = (n+1)\big(T(x_1, \dots, x_n, z) - T(x_1, \dots, x_n)\big).
$$
Bajo condiciones de regularidad, $\sqrt{n}\,(T(\hat{F}_n) - T(F)) \xrightarrow{d} \mathcal{N}\big(0,\ \mathbb{E}_F[\operatorname{IF}(X; T, F)^2]\big)$.
:::

:::nota[Qué significa cada símbolo]
- $T$: funcional del estimador; $F$: distribución de los datos; $z$: punto donde se agrega contaminación.
- $\varepsilon$: fracción contaminada; $\delta_z$: masa puntual en $z$; $\operatorname{IF}$: función de influencia.
- $\operatorname{SC}_n$: curva de sensibilidad; $x_i$: datos; $n$: tamaño de muestra; $\hat{F}_n$: distribución empírica.
- $\xrightarrow{d}$: convergencia en distribución; $\mathbb{E}_F$: esperanza bajo $F$.
:::

## Cómo usar la visualización

Arriba están los 20 paquetes y, en ámbar, el paquete extra de peso $z$, que recorre de 0 a 20 kg. Abajo se trazan las curvas de sensibilidad de la media, la mediana, Huber y Tukey conforme avanza $z$. El encabezado da el valor de cada curva en la posición actual.

Experimentos sugeridos:

1. Detener la animación con $z$ en 15 kg y comparar: la media sigue subiendo, Huber se aplanó y Tukey ya regresó hacia cero.
2. Observar el salto de la mediana al cruzar el centro de los datos.
3. Aumentar $n$ a 60: las curvas se suavizan y se parecen más a las funciones de influencia teóricas.

## Ejemplo

Funciones de influencia en la normal estándar $F = \Phi$, con mediana y media 0:

1. Media: $\operatorname{IF}(z) = z$. Varianza asintótica $\mathbb{E}[X^2] = 1$.
2. Mediana: $\operatorname{IF}(z) = \frac{\operatorname{sign}(z)}{2\varphi(0)} = \pm 1.2533$. Varianza asintótica $1.2533^2 = 1.571 = \pi/2$; eficiencia $1/1.571 = 0.64$.
3. Huber con $k = 1.345$: $\operatorname{IF}(z) = \psi_k(z)/\mathbb{E}[\psi_k'(X)]$, con $\mathbb{E}[\psi_k'] = P(|X| \le k) = 0.821$. Para $z = 3$: $1.345/0.821 = 1.64$, el mismo valor que para cualquier $z \ge 1.345$.

:::figura[Sesenta paquetes: con más datos las curvas de sensibilidad se parecen a las funciones de influencia teóricas, una recta, un escalón, una recta recortada y una curva que regresa a cero.]{componente="RobustnessLab"}
```yaml
modo: influencia
n: 60
```
:::

## Propiedades

- **Sensibilidad al error grueso:** $\gamma^{*} = \sup_z |\operatorname{IF}(z)|$; es infinita para la media y finita para la mediana y Huber.
- **Estimadores M:** $\operatorname{IF}(z) = \psi(z - \mu)/\mathbb{E}[\psi'(X - \mu)]$; la forma de $\psi$ es la forma de la influencia.
- **Redescendientes:** si $\psi$ vale 0 lejos del centro (Tukey), los datos extremos no influyen nada.
- **Varianza asintótica** $\mathbb{E}[\operatorname{IF}^2]$: acotar la influencia cuesta eficiencia, y la constante $k$ regula ese compromiso.
- **Esperanza cero:** $\mathbb{E}_F[\operatorname{IF}(X; T, F)] = 0$.

:::figura[Muestra de solo 8 paquetes: la curva de sensibilidad es irregular, porque cada dato pesa mucho en una muestra chica.]{componente="RobustnessLab"}
```yaml
modo: influencia
n: 8
```
:::

## Errores comunes

- **Confundir influencia acotada con punto de quiebre alto.** Huber en regresión tiene influencia acotada en los residuos, pero no en los puntos de apalancamiento, y su punto de quiebre es 0.
- **Leer la curva de sensibilidad como exacta.** Es una aproximación de muestra finita y depende de los datos.
- **Pensar que influencia cero en los extremos no tiene costo.** Los estimadores redescendientes pueden tener varias soluciones y requieren un buen punto de partida.

:::figura[Otra muestra de 20 paquetes: la diferencia entre la recta de la media y la curva recortada de Huber es la ganancia en robustez, y la cercanía de ambas en el centro, la eficiencia que se conserva.]{componente="RobustnessLab"}
```yaml
modo: influencia
n: 20
semilla: 5
```
:::

## Conexiones

Complementa al [[punto-de-quiebre]] dentro de la [[robustez-estadistica]]. Para los [[m-estimadores]] coincide con la función $\psi$ reescalada, lo que explica el diseño del [[estimador-m-de-huber]] y de la [[funcion-bicuadrada-de-tukey]].

## Formulario

:::formula[Función de influencia]
$$
\operatorname{IF}(z; T, F) = \lim_{\varepsilon \to 0} \frac{T\big((1-\varepsilon)F + \varepsilon\delta_z\big) - T(F)}{\varepsilon}
$$

- $T$: funcional del estimador; $F$: distribución; $\delta_z$: masa en $z$; $\varepsilon$: fracción de contaminación.
:::

:::formula[Curva de sensibilidad]
$$
\operatorname{SC}_n(z) = (n+1)\big(T(x_1, \dots, x_n, z) - T(x_1, \dots, x_n)\big)
$$

- $n$: tamaño de la muestra original; $z$: dato agregado; $x_i$: datos.
:::

:::formula[Influencia de un estimador M de posición]
$$
\operatorname{IF}(z) = \frac{\psi(z - \mu)}{\mathbb{E}_F[\psi'(X - \mu)]}
$$

- $\psi$: función de influencia del estimador M; $\psi'$: su derivada; $\mu$: valor del estimador en $F$.
:::

:::formula[Varianza asintótica y sensibilidad al error grueso]
$$
\sigma^2_T = \mathbb{E}_F\big[\operatorname{IF}(X; T, F)^2\big],\qquad \gamma^{*} = \sup_z |\operatorname{IF}(z; T, F)|
$$

- $\sigma^2_T$: varianza asintótica de $\sqrt{n}\,(T(\hat{F}_n) - T(F))$; $\gamma^{*}$: mayor influencia posible de un dato.
:::

:::formula[Mediana en la normal estándar]
$$
\operatorname{IF}(z) = \frac{\operatorname{sign}(z)}{2\varphi(0)} = \pm\sqrt{\pi/2}
$$

- $\varphi(0) = 1/\sqrt{2\pi}$: densidad normal estándar en 0; $\operatorname{sign}$: signo.
:::
