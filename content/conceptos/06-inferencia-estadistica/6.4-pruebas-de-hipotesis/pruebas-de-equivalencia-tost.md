---
id: pruebas-de-equivalencia-tost
titulo: Pruebas de equivalencia (TOST)
titulo_en: Equivalence tests (two one-sided tests)
alias:
  - TOST
  - dos pruebas unilaterales
  - prueba de equivalencia
modulo: 6
submodulo: '6.4'
orden: 36
nivel: intermedio
prerrequisitos:
  - dualidad-entre-pruebas-e-intervalos
  - prueba-t-de-una-muestra
etiquetas:
  - inferencia
  - equivalencia
  - no inferioridad
  - pruebas unilaterales
resumen: >
  Para demostrar que una diferencia es despreciable, se fija un margen y se prueba que la diferencia está dentro
  de él con dos pruebas unilaterales. Equivale a que el intervalo de confianza al 90 % quede dentro del margen.
formula: 'H_0: |\mu - \mu_0| \ge \delta\quad \text{frente a}\quad H_1: |\mu - \mu_0| < \delta,\qquad p = \max(p_{\text{inf}},\ p_{\text{sup}})'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: equivalencia
    diferencia: 0.2
    margen: 1
    n: 30
    sigma: 2
referencias:
  - clave: wasserman
  - clave: kohavi
publicado: true
---

## Intuición

Una farmacéutica quiere mostrar que su versión genérica de un medicamento produce la misma concentración en sangre que el original. Una prueba usual que no rechaza "no hay diferencia" no sirve: la falta de significancia puede deberse a poca potencia. Hay que invertir la carga de la prueba y poner la equivalencia en la alternativa.

Primero se fija un margen $\delta$ de diferencias irrelevantes. Luego se hacen dos pruebas unilaterales: una para descartar que la diferencia sea menor que $-\delta$ y otra para descartar que sea mayor que $\delta$. Si ambas rechazan, se concluye equivalencia. Gráficamente, basta que el intervalo de confianza al 90 % quede completo dentro de $(-\delta, \delta)$.

## Definición

:::definicion[Procedimiento TOST]
Para $H_0: \mu - \mu_0 \le -\delta$ o $\mu - \mu_0 \ge \delta$ frente a $H_1: -\delta < \mu - \mu_0 < \delta$:

1. Prueba 1: $H_{01}: \mu - \mu_0 \le -\delta$ con $t_1 = (\bar{x} - \mu_0 + \delta)/(s/\sqrt{n})$, cola derecha.
2. Prueba 2: $H_{02}: \mu - \mu_0 \ge \delta$ con $t_2 = (\bar{x} - \mu_0 - \delta)/(s/\sqrt{n})$, cola izquierda.

Se declara equivalencia al nivel $\alpha$ si ambas rechazan; el valor p es $\max(p_1, p_2)$.
:::

Equivalentemente: el intervalo de confianza al $1 - 2\alpha$ está contenido en $(\mu_0 - \delta,\ \mu_0 + \delta)$.

:::nota[Qué significa cada símbolo]
- $\mu$: media real; $\mu_0$: valor de referencia; $\delta$: margen de equivalencia.
- $\bar{x}$, $s$, $n$: media, desviación y tamaño de la muestra.
- $t_1$, $t_2$: estadísticos de las dos pruebas; $p_1$, $p_2$: sus valores p; $\alpha$: nivel.
:::

## Cómo usar la visualización

Estudios con diferencia real 0.2, margen 1 y 30 observaciones con desviación 2. Cada renglón es un intervalo al 90 %; la franja verde es la zona de equivalencia. Las lecturas comparan cuántas veces se declara equivalencia y cuántas la prueba usual encuentra diferencia significativa.

Experimentos sugeridos:

1. Con estos valores se declara equivalencia en más de la mitad de los estudios.
2. Bajar $n$ a 10: los intervalos se ensanchan y la equivalencia casi nunca se demuestra.
3. Subir $n$ a 400 con diferencia 0.5: la prueba usual encuentra diferencia y, a la vez, se demuestra equivalencia.

## Ejemplo

Dos básculas pesan los mismos 12 paquetes; las diferencias (kg) tienen $\bar{d} = 0.108$ y $s = 0.318$. Margen: 0.5 kg.

1. $t_1 = (0.108 + 0.5)/(0.318/\sqrt{12}) = 6.62$, $p_1 < 0.0001$.
2. $t_2 = (0.108 - 0.5)/(0.318/\sqrt{12}) = -4.27$, $p_2 = 0.0007$.
3. $p_{\text{TOST}} = 0.0007$: las básculas son equivalentes dentro de medio kilo.
4. La prueba usual de diferencia cero da $p = 0.26$, que por sí sola no permitía concluir nada.

:::figura[Doce paquetes con diferencia real 0.1 kg y margen 0.5: la equivalencia se demuestra en la gran mayoría de los estudios.]{componente="HypothesisTestViz"}
```yaml
modo: equivalencia
diferencia: 0.1
margen: 0.5
n: 12
sigma: 0.3
```
:::

## Propiedades

- **Nivel α con intervalo al 1 - 2α:** cada prueba unilateral usa nivel $\alpha$.
- **Requiere potencia:** con muestras pequeñas el intervalo no cabe en el margen.
- **No inferioridad:** usar solo una de las dos pruebas demuestra que un tratamiento no es peor que otro por más de $\delta$.
- **El margen se fija antes** con criterios del contexto, no estadísticos.

:::figura[Sin diferencia real pero con 10 datos muy variables: la equivalencia casi nunca se demuestra.]{componente="HypothesisTestViz"}
```yaml
modo: equivalencia
diferencia: 0
margen: 0.5
n: 10
sigma: 2
```
:::

## Errores comunes

- **Tomar un valor p no significativo como prueba de equivalencia.** Es la confusión que TOST resuelve.
- **Elegir el margen después de ver los datos.** Invalida la prueba.
- **Creer que "diferente" y "equivalente" se excluyen.** Con muchos datos una diferencia puede ser significativa y a la vez menor que el margen.

:::figura[Con 400 datos y diferencia real 0.5, la prueba usual detecta la diferencia y TOST demuestra que está dentro del margen 1.]{componente="HypothesisTestViz"}
```yaml
modo: equivalencia
diferencia: 0.5
margen: 1
n: 400
sigma: 2
```
:::

## Conexiones

Se basa en la [[dualidad-entre-pruebas-e-intervalos]] y en dos pruebas unilaterales como las de [[pruebas-de-una-y-dos-colas]], aplicadas con la [[prueba-t-de-una-muestra]]. Formaliza la distinción entre [[significancia-estadistica-vs-significancia-practica]].

## Formulario

:::formula[Estadísticos de TOST]
$$
t_1 = \frac{\bar{x} - \mu_0 + \delta}{s/\sqrt{n}},\qquad t_2 = \frac{\bar{x} - \mu_0 - \delta}{s/\sqrt{n}}
$$

- $t_1$, $t_2$: estadísticos de las dos pruebas unilaterales; $\bar{x}$: media muestral; $\mu_0$: valor de referencia; $\delta$: margen de equivalencia; $s$: desviación muestral; $n$: tamaño.
:::

:::formula[Decisión equivalente con intervalo]
$$
\bar{x} \pm t_{n-1,\,1-\alpha}\frac{s}{\sqrt{n}} \subset (\mu_0 - \delta,\ \mu_0 + \delta)
$$

- $\bar{x}$, $s$, $n$: media, desviación y tamaño; $t_{n-1,\,1-\alpha}$: cuantil de Student; $\mu_0$: referencia; $\delta$: margen; $\alpha$: nivel de cada prueba unilateral. Es un intervalo al $1 - 2\alpha$ dentro del margen.
:::

:::formula[Valor p]
$$
p_{\text{TOST}} = \max(p_1,\ p_2)
$$

- $p_{\text{TOST}}$: valor p de la prueba de equivalencia; $p_1$, $p_2$: valores p de cada prueba unilateral.
:::
